import { useState, useRef } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Flashcard } from '../types';
import { BorderRadius, Colors, FontSize, Spacing } from '../lib/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;

interface FlashcardSwiperProps {
  flashcards: Flashcard[];
  initialIndex?: number;
  onCardResult?: (cardId: string, correct: boolean) => void;
  onComplete: (results: { cardId: string; correct: boolean }[]) => void;
  onQuit: () => void;
}

export default function FlashcardSwiper({ flashcards, initialIndex = 0, onCardResult, onComplete, onQuit }: FlashcardSwiperProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isFlipped, setIsFlipped] = useState(false);
  const [results, setResults] = useState<{ cardId: string; correct: boolean }[]>([]);

  const translateX = useRef(new Animated.Value(0)).current;
  const flipAnim = useRef(new Animated.Value(0)).current;

  const card = flashcards[currentIndex];

  const handleNext = (correct: boolean) => {
    const newResults = [...results, { cardId: card.id, correct }];
    setResults(newResults);
    onCardResult?.(card.id, correct);

    Animated.timing(translateX, {
      toValue: correct ? SCREEN_WIDTH : -SCREEN_WIDTH,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      if (currentIndex + 1 >= flashcards.length) {
        onComplete(newResults);
      } else {
        translateX.setValue(0);
        flipAnim.setValue(0);
        setIsFlipped(false);
        setCurrentIndex(i => i + 1);
      }
    });
  };

  const flip = () => {
    const toValue = isFlipped ? 0 : 1;
    Animated.timing(flipAnim, {
      toValue,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setIsFlipped(!isFlipped));
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 10,
      onPanResponderMove: (_, gs) => { translateX.setValue(gs.dx); },
      onPanResponderRelease: (_, gs) => {
        if (gs.dx > SWIPE_THRESHOLD) {
          handleNext(true);
        } else if (gs.dx < -SWIPE_THRESHOLD) {
          handleNext(false);
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const frontRotate = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const backRotate = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const frontOpacity = flipAnim.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity = flipAnim.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });

  if (!card) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onQuit} style={styles.quitButton}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.progressText}>{currentIndex + 1} / {flashcards.length}</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.hints}>
        <Text style={[styles.hint, styles.hintLeft]}>← À revoir</Text>
        <Text style={[styles.hint, styles.hintRight]}>Acquis →</Text>
      </View>

      <Animated.View
        style={[styles.cardWrapper, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity activeOpacity={0.95} onPress={flip} style={styles.cardTouchable}>
          <Animated.View style={[styles.card, styles.cardFront, { transform: [{ rotateY: frontRotate }], opacity: frontOpacity }]}>
            <Text style={styles.cardLabel}>QUESTION</Text>
            <Text style={styles.cardText}>{card.front}</Text>
            <Text style={styles.tapHint}>Appuyer pour retourner</Text>
          </Animated.View>
          <Animated.View style={[styles.card, styles.cardBack, { transform: [{ rotateY: backRotate }], opacity: backOpacity }]}>
            <Text style={[styles.cardLabel, styles.cardBackLabel]}>RÉPONSE</Text>
            <Text style={[styles.cardText, styles.cardBackText]}>{card.back}</Text>
            <Text style={[styles.tapHint, styles.cardBackLabel]}>Swipe pour continuer</Text>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

      <View style={styles.buttons}>
        <TouchableOpacity style={[styles.actionButton, styles.wrongButton]} onPress={() => handleNext(false)}>
          <Text style={styles.wrongButtonText}>À revoir</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.correctButton]} onPress={() => handleNext(true)}>
          <Text style={styles.correctButtonText}>Acquis</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  quitButton: { padding: Spacing.xs },
  progressText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textSecondary },
  hints: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  hint: { fontSize: FontSize.sm, fontWeight: '600' },
  hintLeft: { color: Colors.error },
  hintRight: { color: Colors.success },
  cardWrapper: { flex: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  cardTouchable: { flex: 1 },
  card: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardFront: { backgroundColor: Colors.surface },
  cardBack: { backgroundColor: Colors.primaryDark },
  cardLabel: {
    position: 'absolute',
    top: Spacing.lg,
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 1,
  },
  cardBackLabel: { color: 'rgba(255,255,255,0.6)' },
  cardText: { fontSize: FontSize.xl, textAlign: 'center', color: Colors.text, lineHeight: 32 },
  cardBackText: { color: Colors.surface },
  tapHint: { position: 'absolute', bottom: Spacing.lg, fontSize: FontSize.xs, color: Colors.textLight },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  wrongButton: { backgroundColor: `${Colors.error}15`, borderWidth: 1, borderColor: Colors.error },
  correctButton: { backgroundColor: `${Colors.success}15`, borderWidth: 1, borderColor: Colors.success },
  wrongButtonText: { color: Colors.error, fontWeight: '600', fontSize: FontSize.md },
  correctButtonText: { color: Colors.success, fontWeight: '600', fontSize: FontSize.md },
});
