import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMcqs } from '../../../hooks/useMcqs';
import { useStudySession } from '../../../hooks/useStudySession';
import McqQuestion from '../../../components/McqQuestion';
import ProgressBar from '../../../components/ui/ProgressBar';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { Colors, Spacing, FontSize } from '../../../lib/constants';

export default function McqScreen() {
  const { id, startIndex, shuffle } = useLocalSearchParams<{ id: string; startIndex?: string; shuffle?: string }>();
  const initialIndex = startIndex ? parseInt(startIndex, 10) : 0;
  const router = useRouter();
  const { mcqs: rawMcqs, loading } = useMcqs(id);
  const mcqs = useMemo(() =>
    shuffle === 'true' ? [...rawMcqs].sort(() => Math.random() - 0.5) : rawMcqs,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawMcqs, shuffle]
  );
  const { startSession, recordResult, completeSession } = useStudySession();
  const sessionIdRef = useRef<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [answered, setAnswered] = useState(false);
  const [results, setResults] = useState<{ mcqId: string; correct: boolean }[]>([]);

  useEffect(() => {
    if (loading || mcqs.length === 0 || sessionIdRef.current) return;
    startSession(id, 'mcq', mcqs.length)
      .then(session => { sessionIdRef.current = session.id; })
      .catch(err => console.error('[mcq] startSession failed:', err));
  }, [loading, mcqs.length, id, startSession]);

  const mcq = mcqs[currentIndex];
  const progress = mcqs.length > 0 ? (currentIndex + 1) / mcqs.length : 0;

  const handleAnswer = (correct: boolean) => {
    setAnswered(true);
    setResults(prev => [...prev, { mcqId: mcq.id, correct }]);
    if (sessionIdRef.current) {
      recordResult(sessionIdRef.current, mcq.id, 'mcq', correct)
        .catch(err => console.error('[mcq] recordResult failed:', err));
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= mcqs.length) {
      const allResults = [...results];
      const correctCount = allResults.filter(r => r.correct).length;
      if (sessionIdRef.current) {
        completeSession(sessionIdRef.current, correctCount).catch(() => {});
      }
      router.replace({
        pathname: `/deck/${id}/results`,
        params: {
          correct: correctCount.toString(),
          total: allResults.length.toString(),
          type: 'mcq',
        },
      });
    } else {
      setCurrentIndex(currentIndex + 1);
      setAnswered(false);
    }
  };

  const handleClose = () => router.back();

  if (loading) return <LoadingOverlay message="Chargement du QCM..." />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.counter}>{currentIndex + 1} / {mcqs.length}</Text>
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
  counter: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textSecondary },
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
    borderRadius: 12,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  nextButtonText: { color: Colors.surface, fontSize: FontSize.md, fontWeight: '600' },
});
