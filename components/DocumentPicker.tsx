import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, FontSize, BorderRadius } from '../lib/constants';

export interface PickedDocument {
  uri: string;
  name: string;
  type: 'pdf' | 'image' | 'text';
  mimeType?: string;
  size?: number;
}

interface DocumentPickerProps {
  onPick: (doc: PickedDocument) => void;
}

export default function DocumentPickerComponent({ onPick }: DocumentPickerProps) {
  const pickDocument = async () => {
    const result = await DocPicker.getDocumentAsync({
      type: ['application/pdf', 'text/plain', 'text/markdown'],
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const isPdf = asset.mimeType?.includes('pdf');
      onPick({
        uri: asset.uri,
        name: asset.name,
        type: isPdf ? 'pdf' : 'text',
        mimeType: asset.mimeType ?? undefined,
        size: asset.size ?? undefined,
      });
    }
  };

  const pickImage = async (useCamera: boolean) => {
    if (useCamera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.8,
        });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const name = asset.fileName || `photo_${Date.now()}.jpg`;
      onPick({
        uri: asset.uri,
        name,
        type: 'image',
        mimeType: asset.mimeType ?? 'image/jpeg',
      });
    }
  };

  return (
    <View style={styles.container}>
      <PickOption
        icon="document-text"
        label="PDF ou texte"
        subtitle="Choisir un fichier"
        onPress={pickDocument}
      />
      <PickOption
        icon="camera"
        label="Prendre une photo"
        subtitle="Photo d'un cours"
        onPress={() => pickImage(true)}
      />
      <PickOption
        icon="images"
        label="Galerie"
        subtitle="Image existante"
        onPress={() => pickImage(false)}
      />
    </View>
  );
}

function PickOption({
  icon,
  label,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.option} onPress={onPress}>
      <View style={styles.iconContainer}>
        <Ionicons name={icon} size={28} color={Colors.primary} />
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionLabel}>{label}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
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
  optionText: {
    flex: 1,
  },
  optionLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  optionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
