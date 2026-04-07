import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFlashcards } from '../../../hooks/useFlashcards';
import { useStudySession } from '../../../hooks/useStudySession';
import FlashcardSwiper from '../../../components/FlashcardSwiper';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { Colors } from '../../../lib/constants';

export default function FlashcardStudyScreen() {
  const { id, startIndex, shuffle } = useLocalSearchParams<{ id: string; startIndex?: string; shuffle?: string }>();
  const initialIndex = startIndex ? parseInt(startIndex, 10) : 0;
  const router = useRouter();
  const { flashcards: rawFlashcards, loading } = useFlashcards(id);
  const flashcards = useMemo(() =>
    shuffle === 'true' ? [...rawFlashcards].sort(() => Math.random() - 0.5) : rawFlashcards,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawFlashcards, shuffle]
  );
  const { startSession, recordResult, completeSession } = useStudySession();
  const sessionIdRef = useRef<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    if (loading || flashcards.length === 0 || sessionIdRef.current) return;
    startSession(id, 'flashcard', flashcards.length)
      .then(session => {
        sessionIdRef.current = session.id;
        setSessionReady(true);
      })
      .catch(err => {
        console.error('[flashcards] startSession failed:', err);
        setSessionReady(true); // still allow studying even if tracking fails
      });
  }, [loading, flashcards.length, id, startSession]);

  const handleCardResult = async (cardId: string, correct: boolean) => {
    if (!sessionIdRef.current) return;
    try {
      await recordResult(sessionIdRef.current, cardId, 'flashcard', correct);
    } catch (err) {
      console.error('[flashcards] recordResult failed:', err);
    }
  };

  const handleComplete = async (results: { cardId: string; correct: boolean }[]) => {
    if (sessionIdRef.current) {
      const correctCount = results.filter(r => r.correct).length;
      completeSession(sessionIdRef.current, correctCount).catch(() => {});
    }
    router.push({
      pathname: `/deck/${id}/results`,
      params: {
        correct: results.filter(r => r.correct).length.toString(),
        total: results.length.toString(),
        type: 'flashcard',
      },
    });
  };

  const handleQuit = () => router.back();

  if (loading || !sessionReady) return <LoadingOverlay message="Chargement des flashcards..." />;

  return (
    <SafeAreaView style={styles.container}>
      <FlashcardSwiper
        flashcards={flashcards}
        initialIndex={initialIndex}
        onCardResult={handleCardResult}
        onComplete={handleComplete}
        onQuit={handleQuit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
