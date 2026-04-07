import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { useStudySession } from '../hooks/useStudySession';
import McqQuestion from '../components/McqQuestion';
import ProgressBar from '../components/ui/ProgressBar';
import Button from '../components/ui/Button';
import LoadingOverlay from '../components/ui/LoadingOverlay';
import { BorderRadius, Colors, FontSize, Spacing } from '../lib/constants';
import type { Mcq } from '../types';

interface MixedMcq extends Mcq {
  deckTitle: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function MixMcqScreen() {
  const { deckIds } = useLocalSearchParams<{ deckIds: string }>();
  const router = useRouter();
  const { startSession, recordResult, completeSession } = useStudySession();
  const sessionIdRef = useRef<string | null>(null);
  const firstDeckIdRef = useRef<string | null>(null);

  const [mcqs, setMcqs] = useState<MixedMcq[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [results, setResults] = useState<{ mcqId: string; correct: boolean }[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const ids = deckIds?.split(',').filter(Boolean) ?? [];
    if (ids.length === 0) { setLoading(false); return; }
    firstDeckIdRef.current = ids[0];

    Promise.all([
      supabase.from('mcqs').select('*').in('deck_id', ids).order('sort_order'),
      supabase.from('decks').select('id, title').in('id', ids),
    ]).then(([mcqsRes, decksRes]) => {
      const deckMap = Object.fromEntries((decksRes.data ?? []).map(d => [d.id, d.title]));
      const mixed = shuffle(
        (mcqsRes.data ?? []).map(m => ({ ...m, deckTitle: deckMap[m.deck_id] ?? '' }))
      );
      setMcqs(mixed);
      setLoading(false);

      // Start one session on the first deck
      startSession(ids[0], 'mcq', mixed.length)
        .then(s => { sessionIdRef.current = s.id; })
        .catch(err => console.error('[mix-mcq] startSession failed:', err));
    });
  }, [deckIds]);

  const mcq = mcqs[currentIndex];
  const progress = mcqs.length > 0 ? (currentIndex + 1) / mcqs.length : 0;
  const correctCount = results.filter(r => r.correct).length;

  const handleAnswer = (correct: boolean) => {
    setAnswered(true);
    setResults(prev => [...prev, { mcqId: mcq.id, correct }]);
    if (sessionIdRef.current) {
      recordResult(sessionIdRef.current, mcq.id, 'mcq', correct)
        .catch(err => console.error('[mix-mcq] recordResult failed:', err));
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= mcqs.length) {
      if (sessionIdRef.current) {
        completeSession(sessionIdRef.current, correctCount + (results[results.length - 1]?.correct ? 0 : 0))
          .catch(() => {});
      }
      setDone(true);
    } else {
      setCurrentIndex(i => i + 1);
      setAnswered(false);
    }
  };

  if (loading) return <LoadingOverlay message="Préparation du QCM mixte..." />;

  if (done) {
    const total = results.length;
    const correct = results.filter(r => r.correct).length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.results}>
          <Ionicons
            name={pct >= 70 ? 'trophy' : pct >= 50 ? 'ribbon' : 'refresh-circle'}
            size={72}
            color={pct >= 70 ? Colors.success : pct >= 50 ? Colors.secondary : Colors.error}
          />
          <Text style={styles.resultTitle}>QCM mixte terminé !</Text>
          <Text style={styles.resultScore}>{correct} / {total}</Text>
          <Text style={styles.resultPct}>{pct}%</Text>
          <Button title="Retour" onPress={() => router.back()} style={styles.backBtn} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.counter}>{currentIndex + 1} / {mcqs.length}</Text>
          {mcq?.deckTitle ? (
            <Text style={styles.deckLabel} numberOfLines={1}>{mcq.deckTitle}</Text>
          ) : null}
        </View>
        <View style={{ width: 28 }} />
      </View>

      <ProgressBar progress={progress} style={styles.progressBar} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {mcq && (
          <McqQuestion
            key={mcq.id}
            mcq={mcq}
            onAnswer={handleAnswer}
          />
        )}
      </ScrollView>

      {answered && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>
              {currentIndex + 1 >= mcqs.length ? 'Voir les résultats' : 'Question suivante'}
            </Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.surface} />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  headerCenter: { alignItems: 'center', flex: 1 },
  counter: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textSecondary },
  deckLabel: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
    maxWidth: 200,
  },
  progressBar: { marginHorizontal: Spacing.lg, marginBottom: Spacing.md },
  scrollView: { flex: 1 },
  content: { padding: Spacing.lg },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  nextButtonText: { color: Colors.surface, fontSize: FontSize.md, fontWeight: '600' },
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
