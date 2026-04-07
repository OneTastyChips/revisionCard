import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Button from '../../../components/ui/Button';
import { Colors, Spacing, FontSize, BorderRadius } from '../../../lib/constants';

export default function ResultsScreen() {
  const { id, correct, total, type } = useLocalSearchParams<{
    id: string;
    correct: string;
    total: string;
    type: string;
  }>();
  const router = useRouter();

  const correctNum = parseInt(correct || '0', 10);
  const totalNum = parseInt(total || '0', 10);
  const percentage = totalNum > 0 ? Math.round((correctNum / totalNum) * 100) : 0;

  const getEmoji = () => {
    if (percentage >= 80) return 'trophy';
    if (percentage >= 60) return 'thumbs-up';
    if (percentage >= 40) return 'fitness';
    return 'refresh';
  };

  const getMessage = () => {
    if (percentage >= 80) return 'Excellent !';
    if (percentage >= 60) return 'Bien joué !';
    if (percentage >= 40) return 'Pas mal, continue !';
    return 'Il faut réviser encore !';
  };

  const getColor = () => {
    if (percentage >= 80) return Colors.success;
    if (percentage >= 60) return Colors.primary;
    if (percentage >= 40) return Colors.secondary;
    return Colors.error;
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: getColor() + '20' }]}>
          <Ionicons name={getEmoji()} size={48} color={getColor()} />
        </View>

        <Text style={styles.message}>{getMessage()}</Text>

        <Text style={[styles.score, { color: getColor() }]}>
          {percentage}%
        </Text>

        <Text style={styles.detail}>
          {correctNum} / {totalNum} {type === 'mcq' ? 'bonnes réponses' : 'cartes acquises'}
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          title="Recommencer"
          onPress={() => {
            router.back();
            setTimeout(() => {
              router.push(`/deck/${id}/${type === 'mcq' ? 'mcq' : 'flashcards'}`);
            }, 100);
          }}
        />
        <Button
          title="Retour au deck"
          variant="outline"
          onPress={() => router.navigate(`/deck/${id}`)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  message: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  score: {
    fontSize: 64,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },
  detail: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
  },
  actions: {
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
  },
});
