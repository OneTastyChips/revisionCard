import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Mcq } from '../types';

export function useMcqs(deckId: string) {
  const [mcqs, setMcqs] = useState<Mcq[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMcqs = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('mcqs')
      .select('*')
      .eq('deck_id', deckId)
      .order('sort_order');

    if (!error && data) {
      setMcqs(data);
    }
    setLoading(false);
  }, [deckId]);

  useEffect(() => {
    fetchMcqs();
  }, [fetchMcqs]);

  return { mcqs, loading, refresh: fetchMcqs };
}
