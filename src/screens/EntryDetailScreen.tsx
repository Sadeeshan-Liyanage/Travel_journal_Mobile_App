import React from 'react';
import { Alert, Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import { colors, radius } from '../theme';
import { formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'EntryDetail'>;

export default function EntryDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const { getEntry, removeEntry, toggleFavorite } = useEntries();
  const entry = getEntry(id);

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

  const openInMaps = () => {
    if (!entry.place) return;
    const { latitude, longitude } = entry.place;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {entry.photoUri ? (
        <Image source={{ uri: entry.photoUri }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Ionicons name="image-outline" size={48} color={colors.muted} />
        </View>
      )}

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

        {!!entry.place && (
          <View style={styles.placeBox}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <Text style={styles.placeText}>
              {entry.place.address || `${entry.place.latitude.toFixed(4)}, ${entry.place.longitude.toFixed(4)}`}
            </Text>
          </View>
        )}

        {!!entry.description && <Text style={styles.desc}>{entry.description}</Text>}

        <View style={styles.actions}>
          {!!entry.place && <Button title="Open in Maps" icon="map-outline" variant="outline" onPress={openInMaps} />}
          <Button title="Edit" icon="create-outline" onPress={() => navigation.navigate('EntryForm', { id })} />
          <Button title="Delete" icon="trash-outline" variant="danger" onPress={onDelete} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 280 },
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 16,
  },
  placeText: { flex: 1, marginLeft: 8, color: colors.primaryDark, fontWeight: '600' },
  desc: { fontSize: 16, lineHeight: 24, color: colors.text, marginTop: 18 },
  actions: { marginTop: 28, gap: 10 },
});
