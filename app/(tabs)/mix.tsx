import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDecks } from '../../hooks/useDecks';
import { BorderRadius, Colors, FontSize, Spacing } from '../../lib/constants';

export default function MixScreen() {
  const router = useRouter();
  const { decks, refresh } = useDecks();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const eligible = decks.filter(d => d.card_count > 0 || d.mcq_count > 0);

  const selectedDecks = eligible.filter(d => selected.has(d.id));
  const totalCards = selectedDecks.reduce((s, d) => s + d.card_count, 0);
  const totalMcqs = selectedDecks.reduce((s, d) => s + d.mcq_count, 0);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const ids = Array.from(selected).join(',');

  if (eligible.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="shuffle" size={64} color={Colors.textLight} />
        <Text style={styles.emptyTitle}>Aucun deck disponible</Text>
        <Text style={styles.emptySubtitle}>Importez des documents pour créer du contenu.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={eligible}
        keyExtractor={d => d.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={styles.hint}>Sélectionne les matières à mélanger</Text>
        }
        renderItem={({ item }) => {
          const isSelected = selected.has(item.id);
          return (
            <TouchableOpacity
              style={[styles.item, isSelected && styles.itemSelected]}
              onPress={() => toggle(item.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Ionicons name="checkmark" size={14} color={Colors.surface} />}
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.itemSub}>
                  {item.card_count > 0 ? `${item.card_count} flashcards` : ''}
                  {item.card_count > 0 && item.mcq_count > 0 ? ' · ' : ''}
                  {item.mcq_count > 0 ? `${item.mcq_count} QCM` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {selected.size >= 2 && (
        <View style={styles.footer}>
          {totalCards > 0 && (
            <TouchableOpacity
              style={styles.launchButton}
              onPress={() => router.push(`/mix-flashcards?deckIds=${ids}`)}
            >
              <Ionicons name="copy" size={20} color={Colors.surface} />
              <Text style={styles.launchText}>Flashcards · {totalCards} cartes</Text>
            </TouchableOpacity>
          )}
          {totalMcqs > 0 && (
            <TouchableOpacity
              style={[styles.launchButton, styles.launchButtonSecondary]}
              onPress={() => router.push(`/mix-mcq?deckIds=${ids}`)}
            >
              <Ionicons name="help-circle" size={20} color={Colors.primary} />
              <Text style={[styles.launchText, styles.launchTextSecondary]}>QCM · {totalMcqs} questions</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text, marginTop: Spacing.md },
  emptySubtitle: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm },
  list: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: 160 },
  hint: { fontSize: FontSize.sm, color: Colors.textSecondary, marginBottom: Spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemSelected: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}08` },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  itemSub: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.lg,
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  launchButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  launchButtonSecondary: {
    backgroundColor: `${Colors.primary}12`,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  launchText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.surface },
  launchTextSecondary: { color: Colors.primary },
});
