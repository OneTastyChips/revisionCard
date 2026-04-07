import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import type { Deck } from '../../../types';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { BorderRadius, Colors, FontSize, Spacing } from '../../../lib/constants';
import { useFlashcards } from '../../../hooks/useFlashcards';
import { useMcqs } from '../../../hooks/useMcqs';

type Tab = 'info' | 'flashcards' | 'mcqs';

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [deck, setDeck] = useState<Deck | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('info');
  const [failedFlashcardIds, setFailedFlashcardIds] = useState<Set<string>>(new Set());
  const [seenFlashcardIds, setSeenFlashcardIds] = useState<Set<string>>(new Set());
  const [failedMcqIds, setFailedMcqIds] = useState<Set<string>>(new Set());
  const [seenMcqIds, setSeenMcqIds] = useState<Set<string>>(new Set());
  const [showFailedOnly, setShowFailedOnly] = useState(false);
  const [shuffleFlashcards, setShuffleFlashcards] = useState(false);
  const [shuffleMcqs, setShuffleMcqs] = useState(false);

  const { flashcards } = useFlashcards(id);
  const { mcqs } = useMcqs(id);

  useEffect(() => {
    supabase.from('decks').select('*').eq('id', id).single().then(({ data, error }) => {
      if (!error && data) setDeck(data);
      setLoading(false);
    });
  }, [id]);

  const fetchFailedIds = useCallback(async () => {
    const fcIds = flashcards.map(f => f.id);
    if (fcIds.length > 0) {
      const { data: fcResults } = await supabase
        .from('card_results')
        .select('flashcard_id, is_correct, answered_at')
        .in('flashcard_id', fcIds)
        .order('answered_at', { ascending: false });

      if (fcResults) {
        const seen = new Set<string>();
        const failed = new Set<string>();
        for (const r of fcResults) {
          if (!r.flashcard_id || seen.has(r.flashcard_id)) continue;
          seen.add(r.flashcard_id);
          if (!r.is_correct) failed.add(r.flashcard_id);
        }
        setFailedFlashcardIds(failed);
        setSeenFlashcardIds(seen);
      }
    }

    const mcqIds = mcqs.map(m => m.id);
    if (mcqIds.length > 0) {
      const { data: mcqResults } = await supabase
        .from('card_results')
        .select('mcq_id, is_correct, answered_at')
        .in('mcq_id', mcqIds)
        .order('answered_at', { ascending: false });

      if (mcqResults) {
        const seen = new Set<string>();
        const failed = new Set<string>();
        for (const r of mcqResults) {
          if (!r.mcq_id || seen.has(r.mcq_id)) continue;
          seen.add(r.mcq_id);
          if (!r.is_correct) failed.add(r.mcq_id);
        }
        setFailedMcqIds(failed);
        setSeenMcqIds(seen);
      }
    }
  }, [flashcards, mcqs]);

  useFocusEffect(useCallback(() => { fetchFailedIds(); }, [fetchFailedIds]));

  const handleDelete = () => {
    Alert.alert('Supprimer le deck', 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('decks').delete().eq('id', id);
          router.back();
        },
      },
    ]);
  };

  if (loading) return <LoadingOverlay />;
  if (!deck) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Deck introuvable</Text>
      </View>
    );
  }

  const visibleFlashcards = showFailedOnly
    ? flashcards.filter(f => failedFlashcardIds.has(f.id))
    : flashcards;

  const visibleMcqs = showFailedOnly
    ? mcqs.filter(m => failedMcqIds.has(m.id))
    : mcqs;

  const hasFailedFlashcards = failedFlashcardIds.size > 0;
  const hasFailedMcqs = failedMcqIds.size > 0;

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'info' && styles.tabActive]} onPress={() => setTab('info')}>
          <Text style={[styles.tabText, tab === 'info' && styles.tabTextActive]}>Info</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'flashcards' && styles.tabActive]} onPress={() => setTab('flashcards')}>
          <Text style={[styles.tabText, tab === 'flashcards' && styles.tabTextActive]}>Flashcards ({deck.card_count})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'mcqs' && styles.tabActive]} onPress={() => setTab('mcqs')}>
          <Text style={[styles.tabText, tab === 'mcqs' && styles.tabTextActive]}>QCM ({deck.mcq_count})</Text>
        </TouchableOpacity>
      </View>

      {/* Info tab */}
      {tab === 'info' && (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>{deck.title}</Text>
            {deck.description && <Text style={styles.description}>{deck.description}</Text>}
          </View>
          <View style={styles.statsRow}>
            <Card style={styles.statCard}>
              <Ionicons name="copy" size={28} color={Colors.primary} />
              <Text style={styles.statValue}>{deck.card_count}</Text>
              <Text style={styles.statLabel}>Flashcards</Text>
            </Card>
            <Card style={styles.statCard}>
              <Ionicons name="help-circle" size={28} color={Colors.secondary} />
              <Text style={styles.statValue}>{deck.mcq_count}</Text>
              <Text style={styles.statLabel}>QCM</Text>
            </Card>
          </View>
          <View style={styles.actions}>
            {deck.card_count > 0 && (
              <View style={styles.actionRow}>
                <Button
                  title="Réviser les flashcards"
                  onPress={() => router.push(`/deck/${id}/flashcards${shuffleFlashcards ? '?shuffle=true' : ''}`)}
                  style={styles.actionBtn}
                />
                <TouchableOpacity
                  style={[styles.shuffleToggle, shuffleFlashcards && styles.shuffleToggleActive]}
                  onPress={() => setShuffleFlashcards(v => !v)}
                >
                  <Ionicons name="shuffle" size={20} color={shuffleFlashcards ? Colors.surface : Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
            {deck.mcq_count > 0 && (
              <View style={styles.actionRow}>
                <Button
                  title="Passer le QCM"
                  variant="secondary"
                  onPress={() => router.push(`/deck/${id}/mcq${shuffleMcqs ? '?shuffle=true' : ''}`)}
                  style={styles.actionBtn}
                />
                <TouchableOpacity
                  style={[styles.shuffleToggle, shuffleMcqs && styles.shuffleToggleActive]}
                  onPress={() => setShuffleMcqs(v => !v)}
                >
                  <Ionicons name="shuffle" size={20} color={shuffleMcqs ? Colors.surface : Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
            <Button title="Supprimer le deck" variant="outline" onPress={handleDelete} style={styles.deleteButton} />
          </View>
        </ScrollView>
      )}

      {/* Flashcards tab */}
      {tab === 'flashcards' && (
        <>
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, !showFailedOnly && styles.filterChipActive]}
              onPress={() => setShowFailedOnly(false)}
            >
              <Text style={[styles.filterChipText, !showFailedOnly && styles.filterChipTextActive]}>Toutes</Text>
            </TouchableOpacity>
            {hasFailedFlashcards && (
              <TouchableOpacity
                style={[styles.filterChip, showFailedOnly && styles.filterChipFailed]}
                onPress={() => setShowFailedOnly(true)}
              >
                <Text style={[styles.filterChipText, styles.filterChipTextFailed]}>
                  Non acquises ({failedFlashcardIds.size})
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={visibleFlashcards}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const isFailed = failedFlashcardIds.has(item.id);
              const fullIndex = flashcards.findIndex(f => f.id === item.id);
              return (
                <TouchableOpacity
                  style={styles.listItem}
                  onPress={() => router.push(`/deck/${id}/flashcards?startIndex=${fullIndex}`)}
                >
                  <View style={styles.listIndex}>
                    <Text style={styles.listIndexText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.listItemText} numberOfLines={2}>{item.front}</Text>
                  {seenFlashcardIds.has(item.id) && (
                    <View style={[styles.badge, { backgroundColor: isFailed ? Colors.incorrect : Colors.correct }]} />
                  )}
                  <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
                </TouchableOpacity>
              );
            }}
          />
        </>
      )}

      {/* MCQs tab */}
      {tab === 'mcqs' && (
        <>
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, !showFailedOnly && styles.filterChipActive]}
              onPress={() => setShowFailedOnly(false)}
            >
              <Text style={[styles.filterChipText, !showFailedOnly && styles.filterChipTextActive]}>Tous</Text>
            </TouchableOpacity>
            {hasFailedMcqs && (
              <TouchableOpacity
                style={[styles.filterChip, showFailedOnly && styles.filterChipFailed]}
                onPress={() => setShowFailedOnly(true)}
              >
                <Text style={[styles.filterChipText, styles.filterChipTextFailed]}>
                  Ratés ({failedMcqIds.size})
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={visibleMcqs}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const isFailed = failedMcqIds.has(item.id);
              const fullIndex = mcqs.findIndex(m => m.id === item.id);
              return (
                <TouchableOpacity
                  style={styles.listItem}
                  onPress={() => router.push(`/deck/${id}/mcq?startIndex=${fullIndex}`)}
                >
                  <View style={styles.listIndex}>
                    <Text style={styles.listIndexText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.listItemText} numberOfLines={2}>{item.question}</Text>
                  {seenMcqIds.has(item.id) && (
                    <View style={[styles.badge, { backgroundColor: isFailed ? Colors.incorrect : Colors.correct }]} />
                  )}
                  <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
                </TouchableOpacity>
              );
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: FontSize.lg, color: Colors.textSecondary },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tab: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.primary },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  filterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}15`,
  },
  filterChipFailed: {
    borderColor: Colors.incorrect,
    backgroundColor: `${Colors.incorrect}15`,
  },
  filterChipText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.primary },
  filterChipTextFailed: { color: Colors.incorrect },
  badge: { width: 10, height: 10, borderRadius: 5 },
  content: { padding: Spacing.lg },
  header: { marginBottom: Spacing.lg },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  description: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: Spacing.xs },
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  statCard: { flex: 1, alignItems: 'center', padding: Spacing.lg, gap: Spacing.xs },
  statValue: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  statLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  actions: { gap: Spacing.md },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  actionBtn: { flex: 1 },
  shuffleToggle: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shuffleToggleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  deleteButton: { marginTop: Spacing.lg, borderColor: Colors.error },
  listContent: { padding: Spacing.md, gap: Spacing.sm },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  listIndex: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listIndexText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary },
  listItemText: { flex: 1, fontSize: FontSize.md, color: Colors.text },
});
