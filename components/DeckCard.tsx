import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Deck } from '../types';
import { BorderRadius, Colors, FontSize, Spacing } from '../lib/constants';

interface DeckCardProps {
  deck: Deck;
  onPress: () => void;
  onMenu?: () => void;
}

export default function DeckCard({ deck, onPress, onMenu }: DeckCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="library" size={24} color={Colors.primary} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>{deck.title}</Text>
          {deck.description && (
            <Text style={styles.description} numberOfLines={1}>{deck.description}</Text>
          )}
        </View>
        {onMenu && (
          <TouchableOpacity style={styles.menuBtn} onPress={onMenu} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Ionicons name="copy-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.statText}>{deck.card_count} cartes</Text>
        </View>
        <View style={styles.stat}>
          <Ionicons name="help-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.statText}>{deck.mcq_count} QCM</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { flex: 1, justifyContent: 'center' },
  title: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text },
  description: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  menuBtn: { padding: 4, marginTop: -2 },
  stats: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  stat: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  statText: { fontSize: FontSize.sm, color: Colors.textSecondary },
});
