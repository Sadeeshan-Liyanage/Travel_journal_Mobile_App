import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useEntries } from '../context/EntriesContext';
import Button from '../components/Button';
import { disableDailyReminder, enableDailyReminder, isReminderEnabled } from '../services/notificationService';
import { colors, radius, shadow } from '../theme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { entries } = useEntries();
  const [reminder, setReminder] = useState(false);

  useEffect(() => {
    isReminderEnabled().then(setReminder);
  }, []);

  const stats = useMemo(
    () => ({
      total: entries.length,
      places: entries.filter((e) => e.place).length,
      favorites: entries.filter((e) => e.favorite).length,
    }),
    [entries],
  );

  const onToggleReminder = async (next: boolean) => {
    setReminder(next);
    try {
      if (next) {
        const ok = await enableDailyReminder(20, 0);
        if (!ok) {
          setReminder(false);
          Alert.alert('Notifications', 'Please allow notifications in your phone settings to get reminders.');
        }
      } else {
        await disableDailyReminder();
      }
    } catch {
      setReminder(!next);
      Alert.alert('Error', 'Could not update the reminder.');
    }
  };

  const onLogout = () =>
    Alert.alert('Log out', 'Do you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void logout() },
    ]);

  const initial = (user?.displayName ?? user?.email ?? '?').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.name}>{user?.displayName ?? 'Traveller'}</Text>
        <Text style={styles.email}>{user?.email}</Text>

        <View style={styles.stats}>
          <Stat label="Entries" value={stats.total} />
          <Stat label="Places" value={stats.places} />
          <Stat label="Favorites" value={stats.favorites} />
        </View>

        <View style={styles.row}>
          <Ionicons name="notifications-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.rowTitle}>Daily reminder</Text>
            <Text style={styles.rowSub}>A nudge at 8:00 PM to write today's entry</Text>
          </View>
          <Switch
            value={reminder}
            onValueChange={onToggleReminder}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>

        <Button title="Log out" variant="outline" icon="log-out-outline" onPress={onLogout} style={{ marginTop: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, alignItems: 'stretch' },
  avatar: {
    alignSelf: 'center',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  avatarText: { fontSize: 38, fontWeight: '800', color: '#fff' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 12 },
  email: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 2 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 24, marginBottom: 20 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 16, alignItems: 'center', ...shadow },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: 16, ...shadow },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
});


