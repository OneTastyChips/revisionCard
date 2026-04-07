import { useCallback } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDecks } from '../hooks/useDecks';
import DeckCard from '../components/DeckCard';
import LoadingOverlay from '../components/ui/LoadingOverlay';
import { Colors, FontSize, Spacing } from '../lib/constants';
import type { Deck } from '../types';

export default function ArchivesScreen() {
  const router = useRouter();
  const { decks, loading, refresh, unarchiveDeck, deleteDeck } = useDecks({ archived: true });

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handleMenu = (deck: Deck) => {
    Alert.alert(deck.title, undefined, [
      {
        text: '📤 Désarchiver',
        onPress: () => unarchiveDeck(deck.id),
      },
      {
        text: '🗑️ Supprimer définitivement',
        style: 'destructive',
        onPress: () => Alert.alert('Supprimer', `Supprimer "${deck.title}" définitivement ?`, [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Supprimer', style: 'destructive', onPress: () => deleteDeck(deck.id) },
        ]),
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  if (loading) return <LoadingOverlay />;

  return (
    <View style={styles.container}>
      <FlatList
        data={decks}
        keyExtractor={d => d.id}
        contentContainerStyle={decks.length === 0 ? styles.emptyContent : styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <DeckCard
            deck={item}
            onPress={() => router.push(`/deck/${item.id}`)}
            onMenu={() => handleMenu(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="archive-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>Aucun deck archivé</Text>
            <Text style={styles.emptySubtitle}>
              Les decks archivés n'apparaissent plus dans vos decks actifs.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xl },
  separator: { height: Spacing.md },
  emptyContent: { flex: 1 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    marginTop: 80,
  },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text, marginTop: Spacing.md },
  emptySubtitle: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm },
});
