import React, { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import LeafletMap, { LeafletMapHandle, MapMarker } from '../components/LeafletMap';
import { Palette, shadow } from '../theme';
import { useTheme } from '../context/ThemeContext';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Map'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function MapScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { entries, loading } = useEntries();
  const mapRef = useRef<LeafletMapHandle>(null);

  const markers = useMemo<MapMarker[]>(
    () =>
      entries
        .filter((e) => e.place)
        .map((e) => ({
          id: e.id,
          latitude: e.place!.latitude,
          longitude: e.place!.longitude,
          title: e.title,
          subtitle: e.place!.address ?? undefined,
        })),
    [entries],
  );

  const openEntry = useCallback((id: string) => navigation.navigate('EntryDetail', { id }), [navigation]);

  if (loading) return <Loading />;

  if (markers.length === 0) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="map-outline"
          title="No pinned places yet"
          message="Pin your location when you add an entry and it will show up here."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <LeafletMap ref={mapRef} mode="view" markers={markers} onOpenMarker={openEntry} />

      <View style={styles.badge} pointerEvents="none">
        <Text style={styles.badgeText}>
          {markers.length} {markers.length === 1 ? 'place' : 'places'}
        </Text>
      </View>
      <Pressable style={styles.fit} onPress={() => mapRef.current?.fitAll()} accessibilityLabel="Show all places">
        <Ionicons name="scan-outline" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: 'center', backgroundColor: colors.bg },
    badge: {
      position: 'absolute',
      top: 16,
      alignSelf: 'center',
      backgroundColor: colors.card,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      ...shadow,
    },
    badgeText: { fontWeight: '700', color: colors.text },
    fit: {
      position: 'absolute',
      right: 16,
      bottom: 24,
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadow,
    },
  });
