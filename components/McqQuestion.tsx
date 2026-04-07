import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Mcq } from '../types';
import { BorderRadius, Colors, FontSize, Spacing } from '../lib/constants';

interface McqQuestionProps {
  mcq: Mcq;
  onAnswer: (correct: boolean) => void;
}

export default function McqQuestion({ mcq, onAnswer }: McqQuestionProps) {
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const isMultiple = mcq.correct_indices.length > 1;

  const toggleSelect = (index: number) => {
    if (submitted) return;
    setSelected(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const handleSubmit = () => {
    if (selected.length === 0 || submitted) return;
    const isCorrect =
      selected.length === mcq.correct_indices.length &&
      selected.every(i => mcq.correct_indices.includes(i));
    setSubmitted(true);
    onAnswer(isCorrect);
  };

  const getChoiceStyle = (index: number) => {
    if (!submitted) {
      return selected.includes(index)
        ? [styles.choice, styles.selectedChoice]
        : styles.choice;
    }
    if (mcq.correct_indices.includes(index)) return [styles.choice, styles.correctChoice];
    if (selected.includes(index)) return [styles.choice, styles.incorrectChoice];
    return [styles.choice, styles.dimmedChoice];
  };

  const getChoiceTextStyle = (index: number) => {
    if (!submitted) return styles.choiceText;
    if (mcq.correct_indices.includes(index)) return [styles.choiceText, styles.correctText];
    if (selected.includes(index)) return [styles.choiceText, styles.incorrectText];
    return [styles.choiceText, styles.dimmedText];
  };

  const labels = ['A', 'B', 'C', 'D'];

  return (
    <View style={styles.container}>

      <Text style={styles.question}>{mcq.question}</Text>

      <View style={styles.choices}>
        {mcq.choices.map((choice, index) => (
          <TouchableOpacity
            key={index}
            style={getChoiceStyle(index)}
            onPress={() => toggleSelect(index)}
            disabled={submitted}
          >
            <View style={[
              styles.label,
              isMultiple && styles.labelSquare,
              submitted && mcq.correct_indices.includes(index) && styles.correctLabel,
              submitted && selected.includes(index) && !mcq.correct_indices.includes(index) && styles.incorrectLabel,
              !submitted && selected.includes(index) && styles.selectedLabel,
            ]}>
              {isMultiple && !submitted && selected.includes(index)
                ? <Ionicons name="checkmark" size={16} color={Colors.surface} />
                : <Text style={[styles.labelText, (submitted || selected.includes(index)) && styles.labelTextActive]}>
                    {labels[index]}
                  </Text>
              }
            </View>
            <Text style={getChoiceTextStyle(index)}>{choice}</Text>
            {submitted && mcq.correct_indices.includes(index) && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.correct} />
            )}
            {submitted && selected.includes(index) && !mcq.correct_indices.includes(index) && (
              <Ionicons name="close-circle" size={22} color={Colors.incorrect} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {!submitted && (
        <TouchableOpacity
          style={[styles.submitButton, selected.length === 0 && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={selected.length === 0}
        >
          <Text style={styles.submitText}>Valider</Text>
        </TouchableOpacity>
      )}

      {submitted && (
        <View style={styles.explanation}>
          <View style={styles.explanationHeader}>
            <Ionicons name="bulb" size={20} color={Colors.secondary} />
            <Text style={styles.explanationTitle}>Explication</Text>
          </View>
          <Text style={styles.explanationText}>{mcq.explanation}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  question: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 26,
    marginBottom: Spacing.lg,
  },
  choices: { gap: Spacing.sm },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  selectedChoice: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}10`,
  },
  correctChoice: {
    borderColor: Colors.correct,
    backgroundColor: `${Colors.correct}10`,
  },
  incorrectChoice: {
    borderColor: Colors.incorrect,
    backgroundColor: `${Colors.incorrect}10`,
  },
  dimmedChoice: { opacity: 0.5 },
  label: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  labelSquare: { borderRadius: BorderRadius.sm },
  selectedLabel: { backgroundColor: Colors.primary },
  correctLabel: { backgroundColor: Colors.correct },
  incorrectLabel: { backgroundColor: Colors.incorrect },
  labelText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  labelTextActive: { color: Colors.surface },
  choiceText: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  correctText: { fontWeight: '600' },
  incorrectText: { color: Colors.textSecondary },
  dimmedText: { color: Colors.textLight },
  submitButton: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.4 },
  submitText: { color: Colors.surface, fontSize: FontSize.md, fontWeight: '600' },
  explanation: {
    marginTop: Spacing.lg,
    backgroundColor: `${Colors.secondary}15`,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  explanationTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.secondary },
  explanationText: { fontSize: FontSize.md, color: Colors.text, lineHeight: 22 },
});
