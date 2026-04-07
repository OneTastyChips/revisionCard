import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.45.0";
import Anthropic from "npm:@anthropic-ai/sdk@^0.52.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Tu es un assistant expert en éducation médicale. Ta tâche est de générer du matériel d'étude de haute qualité à partir du document fourni.

Tu DOIS :
- Générer du contenu basé UNIQUEMENT sur les informations présentes dans le document
- Ne jamais ajouter de connaissances médicales externes non trouvées dans le document
- Créer des flashcards claires et concises adaptées au rappel actif
- Créer des QCM qui testent la compréhension, pas juste la mémorisation
- Inclure des explications qui référencent le contenu spécifique du document

Format de sortie : réponds avec UNIQUEMENT du JSON valide correspondant à cette structure exacte :
{
  "title": "Titre court et descriptif du deck",
  "description": "Résumé en une phrase du contenu du document",
  "flashcards": [
    { "front": "Question ou terme", "back": "Réponse ou définition" }
  ],
  "mcqs": [
    {
      "question": "Texte de la question",
      "choices": ["A", "B", "C", "D"],
      "correct_indices": [0],
      "explanation": "Pourquoi cette/ces réponse(s) est/sont correcte(s), en référençant le document"
    }
  ]
}`;

const USER_PROMPT = `Analyse le document ci-dessus et génère du matériel d'étude.

Adapte le nombre de flashcards et de QCM à la densité d'information du document :
- Document très court ou peu dense (quelques phrases, liste simple) : 3-5 flashcards, 2-3 QCM
- Document moyen (1-5 pages, contenu modéré) : 10-20 flashcards, 5-10 QCM
- Document dense ou long (cours, article scientifique, polycopié) : autant que possible — il n'y a pas de maximum, couvre exhaustivement TOUT le contenu

Pour les documents denses, l'objectif est d'être exhaustif : chaque concept, chaque mécanisme, chaque définition, chaque chiffre clé doit avoir sa flashcard. Génère autant de QCM que nécessaire pour couvrir tous les points importants.
Ne génère jamais plus de flashcards ou de QCM que ce que le document peut justifier. Il vaut mieux moins de cartes de qualité que beaucoup de cartes redondantes ou inventées.

Chaque QCM doit avoir exactement 4 choix. Le nombre de bonnes réponses peut varier de 1 à 4 selon ce que le contenu justifie.
Les explications doivent faire 1-3 phrases et référencer le document.

Concentre-toi EXCLUSIVEMENT sur les connaissances de rang A et rang B (classification ECN/iECN) :
- Rang A : connaissances fondamentales indispensables, à maîtriser absolument
- Rang B : connaissances importantes, fréquemment testées aux ECN

Ignore les détails de rang C ou les informations anecdotiques non testables aux ECN.
Si le document ne mentionne pas explicitement les rangs, identifie toi-même les notions les plus importantes et testables aux ECN.

Base-toi UNIQUEMENT sur le contenu du document fourni. N'ajoute aucune information externe.`;


// Convert ArrayBuffer to base64 safely (chunk-based to avoid call stack overflow)
function toBase64(arrayBuffer: ArrayBuffer): string {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

interface GeneratedContent {
  title: string;
  description: string;
  flashcards: { front: string; back: string }[];
  mcqs: { question: string; choices: string[]; correct_indices: number[]; explanation: string }[];
}

async function callClaude(
  anthropic: Anthropic,
  contentBlocks: Anthropic.ContentBlockParam[]
): Promise<GeneratedContent> {
  const stream = await anthropic.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 64000,
    temperature: 0.3,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: [...contentBlocks, { type: "text", text: USER_PROMPT }] }],
  });

  const response = await stream.finalMessage();
  const responseText = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No valid JSON found in Claude response");

  return JSON.parse(jsonMatch[0]);
}

const MAX_PDF_SIZE = 20 * 1024 * 1024;

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const anthropic = new Anthropic({
      apiKey: Deno.env.get("ANTHROPIC_API_KEY")!,
    });

    const { document_id } = await req.json();
    if (!document_id) {
      return new Response(JSON.stringify({ error: "document_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch document record
    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("*")
      .eq("id", document_id)
      .single();

    if (docError || !doc) {
      return new Response(JSON.stringify({ error: "Document not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update status to processing
    await supabase.from("documents").update({ status: "processing" }).eq("id", document_id);

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("documents")
      .download(doc.storage_path);

    if (downloadError || !fileData) {
      throw new Error(`Failed to download file: ${downloadError?.message}`);
    }

    let generated: GeneratedContent;

    if (doc.file_type === "pdf") {
      const arrayBuffer = await fileData.arrayBuffer();

      if (arrayBuffer.byteLength > MAX_PDF_SIZE) {
        throw new Error("Le PDF dépasse 20MB. Compresse-le avec :\ngs -sDEVICE=pdfwrite -dPDFSETTINGS=/screen -o output.pdf input.pdf");
      }

      const base64 = toBase64(arrayBuffer);
      const blocks: Anthropic.ContentBlockParam[] = [{
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: base64 },
      }];
      generated = await callClaude(anthropic, blocks);
    } else if (doc.file_type === "image") {
      const arrayBuffer = await fileData.arrayBuffer();
      const base64 = toBase64(arrayBuffer);
      const mediaType = doc.storage_path.endsWith(".png") ? "image/png" : "image/jpeg";
      const blocks: Anthropic.ContentBlockParam[] = [{
        type: "image",
        source: { type: "base64", media_type: mediaType, data: base64 },
      }];
      generated = await callClaude(anthropic, blocks);
    } else {
      const text = await fileData.text();
      generated = await callClaude(anthropic, [{ type: "text", text }]);
    }

    // Create deck
    const { data: deck, error: deckError } = await supabase
      .from("decks")
      .insert({
        user_id: doc.user_id,
        document_id: doc.id,
        title: generated.title,
        description: generated.description,
        card_count: generated.flashcards.length,
        mcq_count: generated.mcqs.length,
      })
      .select()
      .single();

    if (deckError) throw deckError;

    // Insert flashcards
    if (generated.flashcards.length > 0) {
      const flashcardsData = generated.flashcards.map((fc, i) => ({
        deck_id: deck.id,
        front: fc.front,
        back: fc.back,
        sort_order: i,
      }));
      const { error: fcError } = await supabase.from("flashcards").insert(flashcardsData);
      if (fcError) throw fcError;
    }

    // Insert MCQs
    if (generated.mcqs.length > 0) {
      const mcqsData = generated.mcqs.map((mcq, i) => ({
        deck_id: deck.id,
        question: mcq.question,
        choices: mcq.choices,
        correct_indices: mcq.correct_indices,
        explanation: mcq.explanation,
        sort_order: i,
      }));
      const { error: mcqError } = await supabase.from("mcqs").insert(mcqsData);
      if (mcqError) throw mcqError;
    }

    // Update document status
    await supabase.from("documents").update({ status: "completed" }).eq("id", document_id);

    return new Response(
      JSON.stringify({ success: true, deck_id: deck.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    if (error?.message?.includes("600 PDF pages")) {
      error.message = "Le PDF dépasse la limite de 600 pages. Divise-le en plusieurs fichiers plus petits.";
    }
    console.error("Process document error:", error);

    try {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      const { document_id } = await req.clone().json();
      if (document_id) {
        await supabase
          .from("documents")
          .update({ status: "failed", error_message: error.message })
          .eq("id", document_id);
      }
    } catch {}

    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
