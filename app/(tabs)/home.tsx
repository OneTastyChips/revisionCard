import { useCallback, useState } from 'react';
import { FlatList, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import ActionSheet from '../../components/ui/ActionSheet';
import type { ActionSheetItem } from '../../components/ui/ActionSheet';
import ConfirmModal from '../../components/ui/ConfirmModal';
import DeckCard from '../../components/DeckCard';
import { useDecks } from '../../hooks/useDecks';
import { useFolders } from '../../hooks/useFolders';
import { BorderRadius, Colors, FontSize, Spacing } from '../../lib/constants';
import type { Deck, Folder } from '../../types';

type ConfirmState = { title: string; message: string; onConfirm: () => void } | null;
type SheetState = { title?: string; items: ActionSheetItem[] } | null;

export default function HomeScreen() {
  const router = useRouter();
  const { decks, loading, refresh, archiveDeck, moveDeck, deleteDeck } = useDecks();
  const { folders, refresh: refreshFolders, createFolder, renameFolder, deleteFolder } = useFolders();

  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<SheetState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [folderModal, setFolderModal] = useState<{ mode: 'create' } | { mode: 'rename'; folder: Folder } | null>(null);
  const [folderInput, setFolderInput] = useState('');

  useFocusEffect(useCallback(() => {
    refresh();
    refreshFolders();
  }, [refresh, refreshFolders]));

  const unfiledDecks = decks.filter(d => d.folder_id === null);
  const searchResults = query.trim()
    ? decks.filter(d => d.title.toLowerCase().includes(query.toLowerCase()))
    : null;

  /* ── Folder modal ── */
  const openCreateFolder = () => { setFolderInput(''); setFolderModal({ mode: 'create' }); };
  const openRenameFolder = (folder: Folder) => { setFolderInput(folder.name); setFolderModal({ mode: 'rename', folder }); };
  const submitFolderModal = () => {
    const name = folderInput.trim();
    if (!name || !folderModal) return;
    if (folderModal.mode === 'create') createFolder(name);
    else renameFolder(folderModal.folder.id, name);
    setFolderModal(null);
  };

  /* ── Deck action sheet ── */
  const openDeckSheet = (deck: Deck) => {
    setSheet({
      title: deck.title,
      items: [
        {
          label: '📁  Déplacer dans un dossier',
          onPress: () => openMoveFolderSheet(deck),
        },
        {
          label: '🗄️  Archiver',
          onPress: () => archiveDeck(deck.id),
        },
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

  const openMoveFolderSheet = (deck: Deck) => {
    const items: ActionSheetItem[] = folders.map(f => ({
      label: f.name,
      onPress: () => moveDeck(deck.id, f.id),
    }));
    if (deck.folder_id !== null) {
      items.push({ label: 'Sans dossier', onPress: () => moveDeck(deck.id, null) });
    }
    setSheet({ title: 'Déplacer dans…', items });
  };

  /* ── Folder action sheet ── */
  const openFolderSheet = (folder: Folder) => {
    setSheet({
      title: folder.name,
      items: [
        { label: '✏️  Renommer', onPress: () => openRenameFolder(folder) },
        {
          label: '🗑️  Supprimer le dossier',
          destructive: true,
          onPress: () => setConfirm({
            title: 'Supprimer le dossier',
            message: `Supprimer "${folder.name}" ? Les decks seront conservés sans dossier.`,
            onConfirm: () => deleteFolder(folder.id),
          }),
        },
      ],
    });
  };

  const renderDeckItem = ({ item }: { item: Deck }) => (
    <DeckCard
      deck={item}
      onPress={() => router.push(`/deck/${item.id}`)}
      onMenu={() => openDeckSheet(item)}
    />
  );

  const isEmpty = decks.length === 0 && folders.length === 0;

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={Colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un deck..."
          placeholderTextColor={Colors.textLight}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      {searchResults !== null ? (
        /* Search results */
        <FlatList
          data={searchResults}
          keyExtractor={d => d.id}
          renderItem={renderDeckItem}
          contentContainerStyle={searchResults.length === 0 ? styles.emptyContent : styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={48} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>Aucun résultat</Text>
              <Text style={styles.emptySubtitle}>Aucun deck ne correspond à « {query} »</Text>
            </View>
          }
        />
      ) : (
        /* Main view */
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => { refresh(); refreshFolders(); }}
              tintColor={Colors.primary}
            />
          }
        >
          {/* Dossiers */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Dossiers</Text>
            <TouchableOpacity style={styles.addFolderBtn} onPress={openCreateFolder}>
              <Ionicons name="add" size={18} color={Colors.primary} />
              <Text style={styles.addFolderText}>Nouveau</Text>
            </TouchableOpacity>
          </View>

          {folders.length === 0 ? (
            <Text style={styles.emptySection}>Aucun dossier — appuyez sur Nouveau pour en créer un.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.folderRow}>
              {folders.map(folder => {
                const count = decks.filter(d => d.folder_id === folder.id).length;
                return (
                  <TouchableOpacity
                    key={folder.id}
                    style={styles.folderChip}
                    onPress={() => router.push(`/folder/${folder.id}`)}
                    onLongPress={() => openFolderSheet(folder)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="folder" size={20} color={folder.color} />
                    <Text style={styles.folderName} numberOfLines={1}>{folder.name}</Text>
                    <View style={styles.folderBadge}>
                      <Text style={styles.folderBadgeText}>{count}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Sans dossier */}
          {(unfiledDecks.length > 0 || isEmpty) && (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sans dossier</Text>
            </View>
          )}

          {isEmpty ? (
            <View style={styles.empty}>
              <Ionicons name="library-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>Aucun deck</Text>
              <Text style={styles.emptySubtitle}>Importez un document pour créer vos premières cartes.</Text>
            </View>
          ) : (
            <View style={styles.deckList}>
              {unfiledDecks.map((deck, i) => (
                <View key={deck.id}>
                  {i > 0 && <View style={styles.separator} />}
                  {renderDeckItem({ item: deck })}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Modals */}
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
      <FolderInputModal
        visible={folderModal !== null}
        value={folderInput}
        onChange={setFolderInput}
        onSubmit={submitFolderModal}
        onClose={() => setFolderModal(null)}
        mode={folderModal?.mode ?? 'create'}
      />
    </View>
  );
}

function FolderInputModal({ visible, value, onChange, onSubmit, onClose, mode }: {
  visible: boolean; value: string; onChange: (v: string) => void;
  onSubmit: () => void; onClose: () => void; mode: 'create' | 'rename';
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.inputModal}>
          <Text style={styles.inputModalTitle}>{mode === 'create' ? 'Nouveau dossier' : 'Renommer'}</Text>
          <TextInput
            style={styles.inputModalField}
            placeholder="Nom du dossier"
            placeholderTextColor={Colors.textLight}
            value={value}
            onChangeText={onChange}
            autoFocus
            onSubmitEditing={onSubmit}
            returnKeyType="done"
          />
          <View style={styles.inputModalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, !value.trim() && styles.confirmBtnDisabled]}
              onPress={onSubmit}
              disabled={!value.trim()}
            >
              <Text style={styles.confirmText}>{mode === 'create' ? 'Créer' : 'Renommer'}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, margin: Spacing.md,
    borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  searchIcon: { marginRight: Spacing.xs },
  searchInput: { flex: 1, paddingVertical: Spacing.md, fontSize: FontSize.md, color: Colors.text },
  scrollContent: { paddingBottom: Spacing.xl },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  emptyContent: { flex: 1 },
  separator: { height: Spacing.md },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: Spacing.sm,
  },
  sectionTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  addFolderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addFolderText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.primary },
  folderRow: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm, gap: Spacing.sm },
  folderChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    gap: Spacing.xs, borderWidth: 1, borderColor: Colors.border,
  },
  folderName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text, maxWidth: 120 },
  folderBadge: { backgroundColor: Colors.borderLight, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  folderBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  emptySection: { fontSize: FontSize.sm, color: Colors.textLight, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  deckList: { paddingHorizontal: Spacing.lg },
  empty: { alignItems: 'center', padding: Spacing.xl, marginTop: Spacing.xl },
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
