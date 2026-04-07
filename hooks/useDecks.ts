import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Deck } from '../types';

interface UseDecksOptions {
  archived?: boolean;
  folderId?: string | null; // null = unfiled, undefined = all
}

export function useDecks(options: UseDecksOptions = {}) {
  const { archived = false, folderId } = options;
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDecks = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('decks')
      .select('*')
      .eq('archived', archived)
      .order('created_at', { ascending: false });

    if (folderId !== undefined) {
      if (folderId === null) {
        query = query.is('folder_id', null);
      } else {
        query = query.eq('folder_id', folderId);
      }
    }

    const { data, error } = await query;
    if (!error && data) setDecks(data);
    setLoading(false);
  }, [archived, folderId]);

  useEffect(() => { fetchDecks(); }, [fetchDecks]);

  const archiveDeck = async (id: string) => {
    const { error } = await supabase.from('decks').update({ archived: true }).eq('id', id);
    if (!error) setDecks(prev => prev.filter(d => d.id !== id));
    return error;
  };

  const unarchiveDeck = async (id: string) => {
    const { error } = await supabase.from('decks').update({ archived: false }).eq('id', id);
    if (!error) setDecks(prev => prev.filter(d => d.id !== id));
    return error;
  };

  const moveDeck = async (id: string, targetFolderId: string | null) => {
    const { error } = await supabase.from('decks').update({ folder_id: targetFolderId }).eq('id', id);
    if (!error) {
      if (folderId !== undefined) {
        // In a folder-specific view: remove deck since it's leaving this folder
        setDecks(prev => prev.filter(d => d.id !== id));
      } else {
        // In the general home view: update folder_id in place
        setDecks(prev => prev.map(d => d.id === id ? { ...d, folder_id: targetFolderId } : d));
      }
    }
    return error;
  };

  const deleteDeck = async (id: string) => {
    const { error } = await supabase.from('decks').delete().eq('id', id);
    if (!error) setDecks(prev => prev.filter(d => d.id !== id));
    return error;
  };

  return { decks, loading, refresh: fetchDecks, archiveDeck, unarchiveDeck, moveDeck, deleteDeck };
}
