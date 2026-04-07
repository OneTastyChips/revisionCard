import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { useStudySession } from '../hooks/useStudySession';
import FlashcardSwiper from '../components/FlashcardSwiper';
import Button from '../components/ui/Button';
import LoadingOverlay from '../components/ui/LoadingOverlay';
import { Colors, FontSize, Spacing } from '../lib/constants';
import type { Flashcard } from '../types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function MixFlashcardsScreen() {
  const { deckIds } = useLocalSearchParams<{ deckIds: string }>();
  const router = useRouter();
  const { startSession, recordResult, completeSession } = useStudySession();
  const sessionIdRef = useRef<string | null>(null);

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    const ids = deckIds?.split(',').filter(Boolean) ?? [];
    if (ids.length === 0) { setLoading(false); return; }

    supabase.from('flashcards').select('*').in('deck_id', ids).then(({ data }) => {
      const mixed = shuffle(data ?? []);
      setFlashcards(mixed);
      setLoading(false);

      startSession(ids[0], 'flashcard', mixed.length)
        .then(s => { sessionIdRef.current = s.id; })
        .catch(err => console.error('[mix-flashcards] startSession failed:', err));
    });
  }, [deckIds]);

  const handleCardResult = async (cardId: string, correct: boolean) => {
    if (!sessionIdRef.current) return;
    recordResult(sessionIdRef.current, cardId, 'flashcard', correct)
      .catch(err => console.error('[mix-flashcards] recordResult failed:', err));
  };

  const handleComplete = (results: { cardId: string; correct: boolean }[]) => {
    const correct = results.filter(r => r.correct).length;
    if (sessionIdRef.current) {
      completeSession(sessionIdRef.current, correct).catch(() => {});
    }
    setScore({ correct, total: results.length });
    setDone(true);
  };

  if (loading) return <LoadingOverlay message="Préparation des flashcards..." />;

  if (done) {
    const pct = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.results}>
          <Ionicons
            name={pct >= 70 ? 'trophy' : pct >= 50 ? 'ribbon' : 'refresh-circle'}
            size={72}
            color={pct >= 70 ? Colors.success : pct >= 50 ? Colors.secondary : Colors.error}
          />
          <Text style={styles.resultTitle}>Flashcards mixtes terminées !</Text>
          <Text style={styles.resultScore}>{score.correct} / {score.total}</Text>
          <Text style={styles.resultPct}>{pct}%</Text>
          <Button title="Retour" onPress={() => router.back()} style={styles.backBtn} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlashcardSwiper
        flashcards={flashcards}
        onCardResult={handleCardResult}
        onComplete={handleComplete}
        onQuit={() => router.back()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  results: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  resultTitle: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  resultScore: { fontSize: 48, fontWeight: '800', color: Colors.text },
  resultPct: { fontSize: FontSize.xl, color: Colors.textSecondary },
  backBtn: { marginTop: Spacing.md, width: '100%' },
});
