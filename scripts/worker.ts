/**
 * Local document processing worker.
 * Replaces the Supabase edge function for local dev — no time limits.
 * Run with: npm run worker
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const SUPABASE_URL = 'http://127.0.0.1:54331';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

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

function toBase64(buffer: Buffer): string {
  return buffer.toString('base64');
}

async function processDocument(documentId: string) {
  console.log(`[worker] Processing document ${documentId}`);

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .single();

  if (docError || !doc) {
    console.error('[worker] Document not found:', docError);
    return;
  }

  await supabase.from('documents').update({ status: 'processing' }).eq('id', documentId);

  try {
    // Download file
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(doc.storage_path);

    if (downloadError || !fileData) throw new Error(`Download failed: ${downloadError?.message}`);

    const buffer = Buffer.from(await fileData.arrayBuffer());
    let contentBlocks: Anthropic.ContentBlockParam[];

    if (doc.file_type === 'pdf') {
      if (buffer.byteLength > 20 * 1024 * 1024) {
        throw new Error('Le PDF dépasse 20MB.');
      }
      contentBlocks = [{
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: toBase64(buffer) },
      }];
    } else if (doc.file_type === 'image') {
      const mediaType = doc.storage_path.endsWith('.png') ? 'image/png' : 'image/jpeg';
      contentBlocks = [{
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: toBase64(buffer) },
      }];
    } else {
      contentBlocks = [{ type: 'text', text: buffer.toString('utf-8') }];
    }

    const startTime = Date.now();
    console.log(`[worker] Calling Claude API... (file: ${doc.file_name}, size: ${(buffer.byteLength / 1024 / 1024).toFixed(1)}MB)`);
    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 64000,
      temperature: 0.3,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: [...contentBlocks, { type: 'text', text: USER_PROMPT }] }],
    });

    process.stdout.write('[worker] Streaming: ');
    stream.on('text', (text) => process.stdout.write(text));

    const response = await stream.finalMessage();
    process.stdout.write('\n');
    const responseText = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map(b => b.text)
      .join('');

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No valid JSON in Claude response');

    const generated = JSON.parse(jsonMatch[0]);
    console.log(`[worker] Generated ${generated.flashcards.length} flashcards, ${generated.mcqs.length} MCQs in ${((Date.now() - startTime) / 1000).toFixed(1)}s`);

    // Create deck
    const { data: deck, error: deckError } = await supabase
      .from('decks')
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

    if (generated.flashcards.length > 0) {
      const { error } = await supabase.from('flashcards').insert(
        generated.flashcards.map((fc: { front: string; back: string }, i: number) => ({
          deck_id: deck.id, front: fc.front, back: fc.back, sort_order: i,
        }))
      );
      if (error) throw error;
    }

    if (generated.mcqs.length > 0) {
      const { error } = await supabase.from('mcqs').insert(
        generated.mcqs.map((mcq: { question: string; choices: string[]; correct_indices: number[]; explanation: string }, i: number) => ({
          deck_id: deck.id,
          question: mcq.question,
          choices: mcq.choices,
          correct_indices: mcq.correct_indices,
          explanation: mcq.explanation,
          sort_order: i,
        }))
      );
      if (error) throw error;
    }

    await supabase.from('documents').update({ status: 'completed' }).eq('id', documentId);
    console.log(`[worker] Done — deck ${deck.id}`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error(`[worker] Error:`, message);
    await supabase.from('documents').update({ status: 'failed', error_message: message }).eq('id', documentId);
  }
}


const inProgress = new Set<string>();

async function safePoll() {
  const { data: docs } = await supabase
    .from('documents')
    .select('id')
    .eq('status', 'processing')
    .order('created_at', { ascending: true })
    .limit(1);

  if (docs && docs.length > 0) {
    const id = docs[0].id;
    if (!inProgress.has(id)) {
      inProgress.add(id);
      processDocument(id).finally(() => inProgress.delete(id));
    }
  }
}

console.log('[worker] Started — polling every 3s');
safePoll();
setInterval(safePoll, 3000);
