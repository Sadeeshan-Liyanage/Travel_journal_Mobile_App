import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { JournalEntry } from '../types';
import { colors, radius, shadow } from '../theme';
import { formatDate } from '../utils/format';

interface Props {
  entry: JournalEntry;
  onPress: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}


function EntryCard({ entry, onPress, onToggleFavorite }: Props) {
  return (
    <Pressable onPress={() => onPress(entry.id)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      {entry.photoUri ? (
        <Image source={{ uri: entry.photoUri }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Ionicons name="image-outline" size={28} color={colors.muted} />
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {entry.title}
        </Text>
        {!!entry.place?.address && (
          <View style={styles.row}>
            <Ionicons name="location-outline" size={14} color={colors.primary} />
            <Text style={styles.place} numberOfLines={1}>
              {entry.place.address}
            </Text>
          </View>
        )}
        {!!entry.description && (
          <Text style={styles.desc} numberOfLines={2}>
            {entry.description}
          </Text>
        )}
        <Text style={styles.date}>{formatDate(entry.createdAt)}</Text>
      </View>

      <Pressable onPress={() => onToggleFavorite(entry.id)} hitSlop={12} style={styles.heart}>
        <Ionicons
          name={entry.favorite ? 'heart' : 'heart-outline'}
          size={22}
          color={entry.favorite ? colors.danger : colors.muted}
        />
      </Pressable>
    </Pressable>
  );
}

export default React.memo(EntryCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
    ...shadow,
  },
  photo: { width: 86, height: 86, borderRadius: radius.sm },
  noPhoto: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, marginLeft: 12, marginRight: 24 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  place: { fontSize: 12, color: colors.primary, marginLeft: 3, flexShrink: 1 },
  desc: { fontSize: 13, color: colors.muted, marginTop: 4 },
  date: { fontSize: 11, color: colors.muted, marginTop: 4 },
  heart: { position: 'absolute', top: 10, right: 10 },
});



