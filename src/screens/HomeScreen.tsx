import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useEntries } from '../context/EntriesContext';
import EntryCard from '../components/EntryCard';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { JournalEntry } from '../types';
import { Palette, shadow } from '../theme';
import { useTheme } from '../context/ThemeContext';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Journal'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user } = useAuth();
  const { displayName } = useProfile();
  const { entries, loading, error, toggleFavorite } = useEntries();
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (onlyFavorites && !e.favorite) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        (e.place?.address ?? '').toLowerCase().includes(q)
      );
    });
  }, [entries, search, onlyFavorites]);

  const openEntry = useCallback((id: string) => navigation.navigate('EntryDetail', { id }), [navigation]);
  const onFavorite = useCallback((id: string) => void toggleFavorite(id), [toggleFavorite]);

  const renderItem = useCallback(
    ({ item }: { item: JournalEntry }) => <EntryCard entry={item} onPress={openEntry} onToggleFavorite={onFavorite} />,
    [openEntry, onFavorite],
  );

  const firstName = displayName.split(' ')[0] || 'traveller';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Hello, {firstName} 👋</Text>
            <Text style={styles.sub}>
              {entries.length} {entries.length === 1 ? 'memory' : 'memories'} saved
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={styles.gear}
            hitSlop={8}
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search title, notes or place"
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {!!search && (
              <Pressable onPress={() => setSearch('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => setOnlyFavorites((v) => !v)}
            style={[styles.favBtn, onlyFavorites && { backgroundColor: colors.danger }]}
            accessibilityLabel="Show favorites only"
          >
            <Ionicons name={onlyFavorites ? 'heart' : 'heart-outline'} size={20} color={onlyFavorites ? '#fff' : colors.danger} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <Loading />
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn't load your journal" message={error} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => e.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          initialNumToRender={6}
          windowSize={7}
          removeClippedSubviews
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            entries.length === 0 ? (
              <EmptyState icon="airplane-outline" title="No memories yet" message="Tap the + button to add your first trip entry." />
            ) : (
              <EmptyState icon="search-outline" title="Nothing found" message="Try a different search or clear the favorites filter." />
            )
          }
        />
      )}

      <Pressable style={styles.fab} onPress={() => navigation.navigate('EntryForm')} accessibilityLabel="Add entry">
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </Pressable>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center' },
  gear: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hello: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, color: colors.text },
  favBtn: {
    width: 46,
    height: 46,
    marginLeft: 10,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { padding: 16, paddingBottom: 100, flexGrow: 1 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});
