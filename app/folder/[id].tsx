import { useCallback, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import DeckCard from '../../components/DeckCard';
import ActionSheet from '../../components/ui/ActionSheet';
import type { ActionSheetItem } from '../../components/ui/ActionSheet';
import ConfirmModal from '../../components/ui/ConfirmModal';
import LoadingOverlay from '../../components/ui/LoadingOverlay';
import { useDecks } from '../../hooks/useDecks';
import { useFolders } from '../../hooks/useFolders';
import { BorderRadius, Colors, FontSize, Spacing } from '../../lib/constants';
import type { Deck } from '../../types';

type ConfirmState = { title: string; message: string; onConfirm: () => void } | null;
type SheetState = { title?: string; items: ActionSheetItem[] } | null;

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { decks, loading, refresh, archiveDeck, moveDeck, deleteDeck } = useDecks({ folderId: id });
  const { folders, refresh: refreshFolders, renameFolder, deleteFolder } = useFolders();

  const [sheet, setSheet] = useState<SheetState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [renameInput, setRenameInput] = useState('');
  const [showRename, setShowRename] = useState(false);

  const folder = folders.find(f => f.id === id);

  useFocusEffect(useCallback(() => {
    refresh();
    refreshFolders();
  }, [refresh, refreshFolders]));

  const openDeckSheet = (deck: Deck) => {
    const otherFolders = folders.filter(f => f.id !== id);
    setSheet({
      title: deck.title,
      items: [
        {
          label: '📁  Déplacer',
          onPress: () => {
            const items: ActionSheetItem[] = [
              ...otherFolders.map(f => ({ label: f.name, onPress: () => moveDeck(deck.id, f.id) })),
              { label: 'Sans dossier', onPress: () => moveDeck(deck.id, null) },
            ];
            setSheet({ title: 'Déplacer dans…', items });
          },
        },
        { label: '🗄️  Archiver', onPress: () => archiveDeck(deck.id) },
        {
          label: '🗑️  Supprimer',
          destructive: true,
          onPress: () => setConfirm({
            title: 'Supprimer le deck',
            message: `Supprimer "${deck.title}" ? Cette action est irréversible.`,
            onConfirm: () => deleteDeck(deck.id),
          }),
        },
      ],
    });
  };

  const openFolderSheet = () => {
    setSheet({
      title: folder?.name,
      items: [
        {
          label: '✏️  Renommer',
          onPress: () => { setRenameInput(folder?.name ?? ''); setShowRename(true); },
        },
        {
          label: '🗑️  Supprimer le dossier',
          destructive: true,
          onPress: () => setConfirm({
            title: 'Supprimer le dossier',
            message: `Supprimer "${folder?.name}" ? Les decks seront conservés sans dossier.`,
            onConfirm: async () => { await deleteFolder(id); router.back(); },
          }),
        },
      ],
    });
  };

  const submitRename = () => {
    if (renameInput.trim()) renameFolder(id, renameInput.trim());
    setShowRename(false);
  };

  if (loading) return <LoadingOverlay />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.titleRow}>
          <Ionicons name="folder" size={22} color={folder?.color ?? Colors.primary} />
          <Text style={styles.title} numberOfLines={1}>{folder?.name ?? 'Dossier'}</Text>
        </View>
        <TouchableOpacity onPress={openFolderSheet} style={styles.menuBtn}>
          <Ionicons name="ellipsis-horizontal" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={decks}
        keyExtractor={d => d.id}
        contentContainerStyle={decks.length === 0 ? styles.emptyContent : styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <DeckCard
            deck={item}
            onPress={() => router.push(`/deck/${item.id}`)}
            onMenu={() => openDeckSheet(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="folder-open-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>Dossier vide</Text>
            <Text style={styles.emptySubtitle}>Déplacez des decks ici depuis l'accueil.</Text>
          </View>
        }
      />

      <ActionSheet
        visible={sheet !== null}
        title={sheet?.title}
        items={sheet?.items ?? []}
        onClose={() => setSheet(null)}
      />
      <ConfirmModal
        visible={confirm !== null}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        onConfirm={confirm?.onConfirm ?? (() => {})}
        onClose={() => setConfirm(null)}
      />

      {/* Rename modal */}
      <Modal visible={showRename} transparent animationType="fade" onRequestClose={() => setShowRename(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowRename(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.inputModal}>
            <Text style={styles.inputModalTitle}>Renommer</Text>
            <TextInput
              style={styles.inputModalField}
              placeholder="Nom du dossier"
              placeholderTextColor={Colors.textLight}
              value={renameInput}
              onChangeText={setRenameInput}
              autoFocus
              onSubmitEditing={submitRename}
              returnKeyType="done"
            />
            <View style={styles.inputModalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowRename(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, !renameInput.trim() && styles.confirmBtnDisabled]}
                onPress={submitRename}
                disabled={!renameInput.trim()}
              >
                <Text style={styles.confirmText}>Renommer</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: { padding: 4 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  menuBtn: { padding: 4 },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xl },
  separator: { height: Spacing.md },
  emptyContent: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl, marginTop: 80 },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text, marginTop: Spacing.md },
  emptySubtitle: { fontSize: FontSize.md, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  inputModal: { backgroundColor: Colors.surface, borderRadius: BorderRadius.xl, padding: Spacing.lg, width: '100%', gap: Spacing.md },
  inputModalTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  inputModalField: { borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, padding: Spacing.md, fontSize: FontSize.md, color: Colors.text },
  inputModalActions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end' },
  cancelBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border },
  cancelText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  confirmBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  confirmBtnDisabled: { opacity: 0.4 },
  confirmText: { fontSize: FontSize.md, color: Colors.surface, fontWeight: '700' },
});
