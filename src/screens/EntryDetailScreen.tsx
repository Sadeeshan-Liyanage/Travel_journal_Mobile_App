import React, { useEffect, useState, useMemo } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import { getCoordsIfAllowed } from '../services/locationService';
import { Palette, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { distanceKm, formatDistance } from '../utils/distance';
import { showLocationAlert } from '../utils/locationAlert';
import PhotoViewer from '../components/PhotoViewer';
import { formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'EntryDetail'>;
type TravelMode = 'driving' | 'walking' | 'transit';

export default function EntryDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id } = route.params;
  const { getEntry, removeEntry, toggleFavorite } = useEntries();
  const entry = getEntry(id);
  const place = entry?.place ?? null;
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const [distance, setDistance] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);

  const calcDistance = async (ask: boolean) => {
    if (!place) return;
    setLocating(true);
    try {
      const me = await getCoordsIfAllowed(ask);
      if (me) setDistance(distanceKm(me, place));
    } catch (e) {
      // automatic checks stay silent; a tap from the user gets a helpful message
      if (ask) showLocationAlert(e);
    } finally {
      setLocating(false);
    }
  };

  // If location permission is already granted, show the distance automatically.
  useEffect(() => {
    if (place) void calcDistance(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place?.latitude, place?.longitude]);

  if (!entry) {
    return <EmptyState icon="alert-circle-outline" title="Entry not found" message="It may have been deleted." />;
  }

  const onDelete = () =>
    Alert.alert('Delete this memory?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          navigation.goBack();
          removeEntry(id).catch(() => Alert.alert('Error', 'Could not delete the entry.'));
        },
      },
    ]);

  // No origin is sent, so Google Maps starts the route from the phone's current location.
  const openDirections = (mode: TravelMode) => {
    if (!place) return;
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}&travelmode=${mode}`,
    ).catch(() => Alert.alert('Error', 'Could not open Google Maps.'));
  };

  const chooseMode = () =>
    Alert.alert('Get directions', 'How will you travel?', [
      { text: 'Driving', onPress: () => openDirections('driving') },
      { text: 'Walking', onPress: () => openDirections('walking') },
      { text: 'Public transport', onPress: () => openDirections('transit') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {entry.photos.length > 0 ? (
        <View>
          <FlatList
            data={entry.photos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item, index }) => (
              <Pressable onPress={() => setViewerIndex(index)} accessibilityLabel="View photo full screen">
                <Image source={{ uri: item }} style={{ width, height: 280 }} resizeMode="cover" />
              </Pressable>
            )}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          />
          <View style={styles.expand} pointerEvents="none">
            <Ionicons name="expand-outline" size={16} color="#fff" />
            <Text style={styles.expandText}>Tap to view</Text>
          </View>
          {entry.photos.length > 1 && (
            <View style={styles.dots}>
              {entry.photos.map((_, i) => (
                <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Ionicons name="image-outline" size={48} color={colors.muted} />
        </View>
      )}

      <PhotoViewer
        visible={viewerIndex !== null}
        photos={entry.photos}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{entry.title}</Text>
          <Ionicons
            name={entry.favorite ? 'heart' : 'heart-outline'}
            size={26}
            color={entry.favorite ? colors.danger : colors.muted}
            onPress={() => void toggleFavorite(id)}
          />
        </View>
        <Text style={styles.date}>{formatDateTime(entry.createdAt)}</Text>

        {!!place && (
          <View style={styles.placeBox}>
            <View style={styles.placeRow}>
              <Ionicons name="location" size={20} color={colors.primary} />
              <Text style={styles.placeText}>
                {place.address || `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`}
              </Text>
            </View>

            <View style={styles.distanceRow}>
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : distance !== null ? (
                <>
                  <Ionicons name="walk-outline" size={16} color={colors.primaryDark} />
                  <Text style={styles.distanceText}>About {formatDistance(distance)} from you (straight line)</Text>
                  <Pressable onPress={() => calcDistance(true)} hitSlop={10}>
                    <Ionicons name="refresh" size={16} color={colors.primary} style={{ marginLeft: 8 }} />
                  </Pressable>
                </>
              ) : (
                <Pressable onPress={() => calcDistance(true)} style={styles.distanceRow}>
                  <Ionicons name="navigate-circle-outline" size={18} color={colors.primary} />
                  <Text style={[styles.distanceText, { color: colors.primary }]}>Show distance from my location</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {!!entry.description && <Text style={styles.desc}>{entry.description}</Text>}

        <View style={styles.actions}>
          {!!place && <Button title="Get directions" icon="navigate" onPress={chooseMode} />}
          <Button title="Edit" icon="create-outline" variant="outline" onPress={() => navigation.navigate('EntryForm', { id })} />
          <Button title="Delete" icon="trash-outline" variant="danger" onPress={onDelete} />
        </View>
      </View>
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  photo: { width: '100%', height: 280 },
  expand: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  expandText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  dots: { position: 'absolute', bottom: 34, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  noPhoto: { backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  body: {
    marginTop: -24,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: 20,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1, fontSize: 24, fontWeight: '800', color: colors.text, marginRight: 12 },
  date: { fontSize: 13, color: colors.muted, marginTop: 4 },
  placeBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 16,
  },
  placeRow: { flexDirection: 'row', alignItems: 'center' },
  placeText: { flex: 1, marginLeft: 8, color: colors.primaryDark, fontWeight: '600' },
  distanceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  distanceText: { marginLeft: 6, fontSize: 13, color: colors.primaryDark },
  desc: { fontSize: 16, lineHeight: 24, color: colors.text, marginTop: 18 },
  actions: { marginTop: 28, gap: 10 },
});
