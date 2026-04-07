import { supabase } from './supabase';

export async function invokeProcessDocument(documentId: string) {
  const { data, error } = await supabase.functions.invoke('process-document', {
    body: { document_id: documentId },
  });

  if (error) {
    throw new Error(data?.error ?? error.message);
  }
  return data as { success: boolean; deck_id: string };
}
