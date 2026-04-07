import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { BorderRadius, Colors, FontSize, Spacing } from '../../lib/constants';

interface Stats {
  totalDecks: number;
  totalSessions: number;
  averageScore: number;
  archivedDecks: number;
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({ totalDecks: 0, totalSessions: 0, averageScore: 0, archivedDecks: 0 });

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    const [decksRes, archivedRes, sessionsRes] = await Promise.all([
      supabase.from('decks').select('id', { count: 'exact', head: true }).eq('archived', false),
      supabase.from('decks').select('id', { count: 'exact', head: true }).eq('archived', true),
      supabase.from('study_sessions').select('correct_count, total_cards').not('completed_at', 'is', null),
    ]);

    const sessions = sessionsRes.data ?? [];
    const totalSessions = sessions.length;
    const averageScore = totalSessions > 0
      ? sessions.reduce((sum, s) => sum + (s.correct_count / s.total_cards), 0) / totalSessions
      : 0;

    setStats({
      totalDecks: decksRes.count ?? 0,
      archivedDecks: archivedRes.count ?? 0,
      totalSessions,
      averageScore,
    });
  };

  const handleSignOut = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </Card>

      <View style={styles.statsRow}>
        <StatItem icon="library" value={stats.totalDecks} label="Decks" />
        <StatItem icon="school" value={stats.totalSessions} label="Sessions" />
        <StatItem icon="trophy" value={`${Math.round(stats.averageScore * 100)}%`} label="Score moyen" />
      </View>

      <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/archives')}>
        <View style={styles.menuRowLeft}>
          <View style={styles.menuIcon}>
            <Ionicons name="archive" size={20} color={Colors.textSecondary} />
          </View>
          <Text style={styles.menuRowText}>Archives</Text>
          {stats.archivedDecks > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{stats.archivedDecks}</Text>
            </View>
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
      </TouchableOpacity>

      <View style={styles.bottom}>
        <Button title="Se déconnecter" variant="outline" onPress={handleSignOut} />
      </View>
    </ScrollView>
  );
}

function StatItem({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string | number; label: string }) {
  return (
    <Card style={styles.statCard}>
      <Ionicons name={icon} size={24} color={Colors.primary} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xl },
  profileCard: { alignItems: 'center', padding: Spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  email: { fontSize: FontSize.md, color: Colors.textSecondary },
  statsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  statCard: { flex: 1, alignItems: 'center', padding: Spacing.md, gap: Spacing.xs },
  statValue: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  statLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  menuRowLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    backgroundColor: `${Colors.textSecondary}18`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuRowText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  badge: {
    backgroundColor: Colors.borderLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.textSecondary },
  bottom: { marginTop: Spacing.xl },
});
