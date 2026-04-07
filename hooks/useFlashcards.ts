import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Flashcard } from '../types';

export function useFlashcards(deckId: string) {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFlashcards = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('flashcards')
      .select('*')
      .eq('deck_id', deckId)
      .order('sort_order');

    if (!error && data) {
      setFlashcards(data);
    }
    setLoading(false);
  }, [deckId]);

  useEffect(() => {
    fetchFlashcards();
  }, [fetchFlashcards]);

  return { flashcards, loading, refresh: fetchFlashcards };
}
