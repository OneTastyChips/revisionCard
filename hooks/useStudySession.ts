import { useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useStudySession() {
  const startSession = useCallback(async (deckId: string, type: 'flashcard' | 'mcq', totalCards: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Non authentifié');

    const { data, error } = await supabase
      .from('study_sessions')
      .insert({
        user_id: user.id,
        deck_id: deckId,
        session_type: type,
        total_cards: totalCards,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }, []);

  const recordResult = useCallback(async (
    sessionId: string,
    cardId: string,
    type: 'flashcard' | 'mcq',
    isCorrect: boolean
  ) => {
    const { error } = await supabase.from('card_results').insert({
      session_id: sessionId,
      [type === 'flashcard' ? 'flashcard_id' : 'mcq_id']: cardId,
      is_correct: isCorrect,
    });
    if (error) throw error;
  }, []);

  const completeSession = useCallback(async (sessionId: string, correctCount: number) => {
    const { error } = await supabase
      .from('study_sessions')
      .update({ completed_at: new Date().toISOString(), correct_count: correctCount })
      .eq('id', sessionId);
    if (error) throw error;
  }, []);

  return { startSession, recordResult, completeSession };
}
