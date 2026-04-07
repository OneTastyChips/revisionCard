import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors, BorderRadius } from '../../lib/constants';

interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  style?: ViewStyle;
}

export default function ProgressBar({ progress, color = Colors.primary, style }: ProgressBarProps) {
  return (
    <View style={[styles.track, style]}>
      <View style={[styles.fill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    backgroundColor: Colors.borderLight,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
});
