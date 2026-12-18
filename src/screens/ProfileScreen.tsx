import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useEntries } from '../context/EntriesContext';
import { useProfile } from '../context/ProfileContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import EditProfileModal from '../components/EditProfileModal';
import { pickAvatar, takeAvatar } from '../services/imageService';
import { disableDailyReminder, enableDailyReminder, isReminderEnabled } from '../services/notificationService';
import { Palette, radius, shadow } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

export default function ProfileScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, logout } = useAuth();
  const { entries } = useEntries();
  const { profile, displayName, photoUri, updateProfile } = useProfile();

  const [reminder, setReminder] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  useEffect(() => {
    isReminderEnabled().then(setReminder);
  }, []);

  // Dashboard numbers, calculated from the entries list.
  const stats = useMemo(() => {
    const now = new Date();
    const countries = new Set<string>();
    let photos = 0;
    let thisMonth = 0;
    let places = 0;
    let favorites = 0;

    for (const e of entries) {
      photos += e.photos?.length ?? 0;
      if (e.favorite) favorites += 1;
      const d = new Date(e.createdAt);
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) thisMonth += 1;
      if (e.place) {
        places += 1;
        const country = e.place.address?.split(',').pop()?.trim();
        if (country) countries.add(country.toLowerCase());
      }
    }
    return { memories: entries.length, places, favorites, photos, countries: countries.size, thisMonth };
  }, [entries]);

  const tiles: { icon: IconName; label: string; value: number }[] = [
    { icon: 'book-outline', label: 'Memories', value: stats.memories },
    { icon: 'location-outline', label: 'Places', value: stats.places },
    { icon: 'heart-outline', label: 'Favorites', value: stats.favorites },
    { icon: 'images-outline', label: 'Photos', value: stats.photos },
    { icon: 'earth-outline', label: 'Countries', value: stats.countries },
    { icon: 'calendar-outline', label: 'This month', value: stats.thisMonth },
  ];

  const changeAvatar = async (get: () => Promise<string | null>) => {
    setAvatarBusy(true);
    try {
      const uri = await get();
      if (uri) await updateProfile({ photoUri: uri });
    } catch (e) {
      Alert.alert('Profile photo', e instanceof Error ? e.message : 'Could not update your photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const removeAvatar = async () => {
    setAvatarBusy(true);
    try {
      await updateProfile({ photoUri: null });
    } catch {
      Alert.alert('Profile photo', 'Could not remove your photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const onAvatarPress = () => {
    const buttons = [
      { text: 'Take photo', onPress: () => void changeAvatar(takeAvatar) },
      { text: 'Choose from gallery', onPress: () => void changeAvatar(pickAvatar) },
      ...(photoUri
        ? [
            {
              text: 'Remove photo',
              style: 'destructive' as const,
              onPress: () => void removeAvatar(),
            },
          ]
        : []),
      { text: 'Cancel', style: 'cancel' as const },
    ];
    Alert.alert('Profile photo', undefined, buttons);
  };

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

  const memberSince = user?.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* ---- header card ---- */}
        <View style={styles.headerCard}>
          <View style={styles.cover} />

          <Pressable onPress={onAvatarPress} disabled={avatarBusy} style={styles.avatarWrap} accessibilityLabel="Change profile photo">
            <View style={styles.avatarRing}>
              <Avatar name={displayName} photoUri={photoUri} size={104} />
              {avatarBusy && (
                <View style={styles.avatarLoading}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
            </View>
            <View style={styles.plusBadge}>
              <Ionicons name={photoUri ? 'camera' : 'add'} size={photoUri ? 17 : 22} color={colors.onPrimary} />
            </View>
          </Pressable>

          <Text style={styles.name}>{displayName}</Text>
          {!!profile?.bio && <Text style={styles.bio}>{profile.bio}</Text>}

          <View style={styles.infoList}>
            <InfoRow icon="mail-outline" text={user?.email ?? ''} />
            {!!profile?.phone && <InfoRow icon="call-outline" text={profile.phone} />}
            {!!memberSince && <InfoRow icon="time-outline" text={`Member since ${memberSince}`} />}
          </View>

          <Button
            title="Edit profile"
            icon="create-outline"
            variant="outline"
            onPress={() => setEditOpen(true)}
            style={{ alignSelf: 'stretch', marginTop: 16 }}
          />
        </View>

        {/* ---- dashboard ---- */}
        <Text style={styles.section}>TRAVEL DASHBOARD</Text>
        <View style={styles.grid}>
          {tiles.map((t) => (
            <View key={t.label} style={styles.tile}>
              <View style={styles.tileIcon}>
                <Ionicons name={t.icon} size={20} color={colors.primary} />
              </View>
              <Text style={styles.tileValue}>{t.value}</Text>
              <Text style={styles.tileLabel}>{t.label}</Text>
            </View>
          ))}
        </View>

        {/* ---- preferences ---- */}
        <Text style={styles.section}>PREFERENCES</Text>
        <View style={styles.row}>
          <View style={styles.rowIcon}>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.rowTitle}>Daily reminder</Text>
            <Text style={styles.rowSub}>A nudge at 8:00 PM to write today's entry</Text>
          </View>
          <Switch value={reminder} onValueChange={onToggleReminder} trackColor={{ true: colors.primary, false: colors.border }} />
        </View>

        <Pressable style={[styles.row, { marginTop: 10 }]} onPress={() => navigation.navigate('Settings')}>
          <View style={styles.rowIcon}>
            <Ionicons name="settings-outline" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.rowTitle}>Settings</Text>
            <Text style={styles.rowSub}>Appearance: light, dark or system</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>

        <Button title="Log out" variant="outline" icon="log-out-outline" onPress={onLogout} style={{ marginTop: 24 }} />
      </ScrollView>

      <EditProfileModal visible={editOpen} onClose={() => setEditOpen(false)} />
    </SafeAreaView>
  );
}

function InfoRow({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <Text style={{ marginLeft: 8, fontSize: 14, color: colors.muted }}>{text}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    container: { padding: 16, paddingBottom: 40 },

    headerCard: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      paddingHorizontal: 20,
      paddingBottom: 20,
      alignItems: 'center',
      overflow: 'hidden',
      ...shadow,
    },
    cover: { alignSelf: 'stretch', height: 84, marginHorizontal: -20, backgroundColor: colors.primary, opacity: 0.9 },
    avatarWrap: { marginTop: -52 },
    avatarRing: { padding: 4, borderRadius: 60, backgroundColor: colors.card },
    avatarLoading: {
      position: 'absolute',
      top: 4,
      left: 4,
      right: 4,
      bottom: 4,
      borderRadius: 60,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    plusBadge: {
      position: 'absolute',
      right: 2,
      bottom: 4,
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.primary,
      borderWidth: 3,
      borderColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 12, textAlign: 'center' },
    bio: { fontSize: 14, color: colors.muted, marginTop: 4, textAlign: 'center' },
    infoList: { marginTop: 10, alignItems: 'center' },

    section: { fontSize: 12, fontWeight: '700', color: colors.muted, letterSpacing: 0.8, marginTop: 24, marginBottom: 10, marginLeft: 4 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      width: '31.5%',
      flexGrow: 1,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      paddingVertical: 14,
      alignItems: 'center',
      ...shadow,
    },
    tileIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileValue: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
    tileLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },

    row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: 14, ...shadow },
    rowIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  });
