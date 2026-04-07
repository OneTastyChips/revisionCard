import { useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import type { PickedDocument } from '../components/DocumentPicker';
import { supabase } from '../lib/supabase';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/constants';

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'completed' | 'failed';

export function useDocumentUpload() {
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [deckId, setDeckId] = useState<string | null>(null);

  const upload = async (doc: PickedDocument) => {
    setStatus('uploading');
    setError(null);
    setDeckId(null);

    try {
      if (doc.type === 'pdf' && doc.size && doc.size > 20 * 1024 * 1024) {
        throw new Error('Le PDF dépasse 20MB. Compresse-le avec :\ngs -sDEVICE=pdfwrite -dPDFSETTINGS=/screen -o output.pdf input.pdf');
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      // Upload directly via FileSystem.uploadAsync to avoid loading large files into memory
      const filePath = `${user.id}/${Date.now()}_${doc.name}`;
      const { data: { session } } = await supabase.auth.getSession();
      const uploadUrl = `${SUPABASE_URL}/storage/v1/object/documents/${filePath}`;
      const uploadResult = await FileSystem.uploadAsync(uploadUrl, doc.uri, {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': SUPABASE_ANON_KEY,
          'Content-Type': doc.mimeType || 'application/octet-stream',
        },
      });

      if (uploadResult.status >= 400) throw new Error(`Upload échoué (${uploadResult.status}): ${uploadResult.body}`);

      // Create document record
      const { data: docRecord, error: insertError } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          file_name: doc.name,
          file_type: doc.type,
          storage_path: filePath,
          status: 'processing',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Worker (npm run worker) picks up the document and processes it
      setStatus('processing');

      // Poll document status until completed or failed
      const maxAttempts = 450; // 15 minutes max (2s intervals)
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise(resolve => setTimeout(resolve, 2000));

        const { data: updatedDoc } = await supabase
          .from('documents')
          .select('status, error_message')
          .eq('id', docRecord.id)
          .single();

        if (updatedDoc?.status === 'completed') {
          const { data: deck } = await supabase
            .from('decks')
            .select('id')
            .eq('document_id', docRecord.id)
            .single();
          setDeckId(deck?.id ?? null);
          setStatus('completed');
          return;
        }

        if (updatedDoc?.status === 'failed') {
          throw new Error(updatedDoc.error_message || 'Échec du traitement');
        }
      }

      throw new Error('Timeout : le traitement a pris trop longtemps');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
      setStatus('failed');
    }
  };

  const reset = () => {
    setStatus('idle');
    setError(null);
    setDeckId(null);
  };

  return { upload, status, error, deckId, reset };
}
