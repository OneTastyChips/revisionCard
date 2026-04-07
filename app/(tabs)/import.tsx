import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import DocumentPickerComponent, { PickedDocument } from '../../components/DocumentPicker';
import { useToast } from '../../lib/toast';
import Button from '../../components/ui/Button';
import { Colors, Spacing, FontSize, BorderRadius } from '../../lib/constants';
import { useDocumentUpload } from '../../hooks/useDocumentUpload';
import { Ionicons } from '@expo/vector-icons';

export default function ImportScreen() {
  const router = useRouter();
  const { upload, status, error, deckId, reset } = useDocumentUpload();
  const { showToast } = useToast();
  const [pickedDoc, setPickedDoc] = useState<PickedDocument | null>(null);

  const handlePick = (doc: PickedDocument) => {
    setPickedDoc(doc);
  };

  const handleGenerate = async () => {
    if (!pickedDoc) return;
    await upload(pickedDoc);
  };

  useEffect(() => {
    if (status === 'completed' && deckId) {
      const id = deckId;
      reset();
      setPickedDoc(null);
      showToast({
        message: 'Deck prêt ! Vos cartes ont été générées.',
        action: { label: 'Voir', onPress: () => router.push(`/deck/${id}`) },
        duration: 8000,
      });
    }
  }, [status, deckId, router, reset, showToast]);

  const handleReset = () => {
    reset();
    setPickedDoc(null);
  };

  if (status === 'uploading' || status === 'processing') {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.processingCard}>
          <Ionicons
            name={status === 'uploading' ? 'cloud-upload' : 'sparkles'}
            size={48}
            color={Colors.primary}
          />
          <Text style={styles.processingTitle}>
            {status === 'uploading' ? 'Envoi du document...' : 'Génération en cours...'}
          </Text>
          <Text style={styles.processingSubtitle}>
            {status === 'uploading'
              ? 'Upload vers le serveur'
              : "L'IA analyse votre document et crée les cartes"}
          </Text>
        </View>
      </View>
    );
  }

if (status === 'failed') {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.processingCard}>
          <Ionicons name="alert-circle" size={64} color={Colors.error} />
          <Text style={styles.processingTitle}>Erreur</Text>
          <Text style={styles.processingSubtitle}>{error}</Text>
          <Button title="Réessayer" onPress={handleReset} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.heading}>Importer un document</Text>
      <Text style={styles.description}>
        Choisissez un document pour générer automatiquement des flashcards et des QCM.
      </Text>

      <DocumentPickerComponent onPick={handlePick} />

      {pickedDoc && (
        <View style={styles.selectedFile}>
          <View style={styles.fileInfo}>
            <Ionicons
              name={pickedDoc.type === 'pdf' ? 'document' : pickedDoc.type === 'image' ? 'image' : 'document-text'}
              size={24}
              color={Colors.primary}
            />
            <View style={styles.fileDetails}>
              <Text style={styles.fileName} numberOfLines={1}>{pickedDoc.name}</Text>
              <Text style={styles.fileType}>{pickedDoc.type.toUpperCase()}</Text>
            </View>
          </View>
          <Button title="Générer les cartes" onPress={handleGenerate} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  heading: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  description: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  selectedFile: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  fileType: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.background,
  },
  processingCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    width: '100%',
    maxWidth: 320,
  },
  processingTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  processingSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  buttonGroup: {
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.sm,
  },
});
