import React, { useLayoutEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import Button from '../components/Button';
import Input from '../components/Input';
import LocationPickerModal from '../components/LocationPickerModal';
import { Place } from '../types';
import { pickPhotos, takePhoto } from '../services/imageService';
import { getCurrentPlace } from '../services/locationService';
import { Palette, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';

type Props = NativeStackScreenProps<RootStackParamList, 'EntryForm'>;

const MAX_PHOTOS = 5;
// Firestore documents are limited to 1 MB, so keep a safety margin for the photos.
const MAX_PHOTO_CHARS = 900_000;

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

export default function EntryFormScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const editId = route.params?.id;
  const { getEntry, addEntry, editEntry } = useEntries();
  const existing = editId ? getEntry(editId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [place, setPlace] = useState<Place | null>(existing?.place ?? null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editId ? 'Edit entry' : 'New entry' });
  }, [navigation, editId]);

  const addPhotos = async (getPhotos: (remaining: number) => Promise<string[]>) => {
    setPhotoBusy(true);
    try {
      const added = await getPhotos(MAX_PHOTOS - photos.length);
      if (added.length) setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
    } catch (e) {
      Alert.alert('Photo', messageOf(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const choosePhoto = () =>
    Alert.alert('Add photo', 'Where should the photo come from?', [
      {
        text: 'Camera',
        onPress: () =>
          addPhotos(async () => {
            const p = await takePhoto();
            return p ? [p] : [];
          }),
      },
      { text: 'Gallery (select many)', onPress: () => addPhotos(pickPhotos) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const removePhoto = (index: number) => setPhotos((prev) => prev.filter((_, i) => i !== index));

  const useMyLocation = async () => {
    setLocBusy(true);
    try {
      setPlace(await getCurrentPlace());
    } catch (e) {
      Alert.alert('Location', messageOf(e));
    } finally {
      setLocBusy(false);
    }
  };

  const onSave = async () => {
    if (title.trim().length < 2) {
      setTitleError('Give your memory a title');
      return;
    }
    if (photos.reduce((sum, p) => sum + p.length, 0) > MAX_PHOTO_CHARS) {
      Alert.alert('Photos too large', 'Please remove one or two photos and try again.');
      return;
    }
    setSaving(true);
    try {
      const input = {
        title: title.trim(),
        description: description.trim(),
        photos,
        place,
        favorite: existing?.favorite ?? false,
      };
      if (editId) await editEntry(editId, input);
      else await addEntry(input);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', messageOf(e));
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.photoHeader}>
          <Text style={styles.label}>Photos</Text>
          <Text style={styles.count}>
            {photos.length}/{MAX_PHOTOS}
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          {photos.map((uri, i) => (
            <View key={i} style={styles.thumbWrap}>
              <Image source={{ uri }} style={styles.thumb} />
              <Pressable style={styles.removePhoto} onPress={() => removePhoto(i)} hitSlop={8}>
                <Ionicons name="close" size={16} color="#fff" />
              </Pressable>
              {i === 0 && (
                <View style={styles.coverTag}>
                  <Text style={styles.coverText}>Cover</Text>
                </View>
              )}
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <Pressable style={styles.addTile} onPress={choosePhoto} disabled={photoBusy}>
              {photoBusy ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="add" size={30} color={colors.primary} />
                  <Text style={styles.addText}>Add photo</Text>
                </>
              )}
            </Pressable>
          )}
        </ScrollView>

        <Input
          label="Title"
          value={title}
          onChangeText={(t) => {
            setTitle(t);
            setTitleError(null);
          }}
          autoCapitalize="sentences"
          placeholder="Sunrise at Mirissa"
          error={titleError}
          maxLength={80}
        />
        <Input
          label="Notes"
          value={description}
          onChangeText={setDescription}
          autoCapitalize="sentences"
          placeholder="What made this moment special?"
          multiline
          textAlignVertical="top"
          style={{ minHeight: 100, paddingTop: 12 }}
        />

        <Text style={styles.label}>Location</Text>
        <View style={styles.locBox}>
          <Ionicons name="location" size={20} color={place ? colors.primary : colors.muted} />
          <Text style={[styles.locText, !place && { color: colors.muted }]} numberOfLines={2}>
            {place ? place.address || `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}` : 'No location pinned'}
          </Text>
          {!!place && (
            <Pressable onPress={() => setPlace(null)} hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <View style={styles.locButtons}>
          <Button title="Choose on map" icon="map-outline" variant="outline" onPress={() => setPickerOpen(true)} style={{ flex: 1 }} />
          <Button title="My location" icon="navigate-outline" variant="outline" onPress={useMyLocation} loading={locBusy} style={{ flex: 1 }} />
        </View>

        <LocationPickerModal
          visible={pickerOpen}
          initial={place}
          onClose={() => setPickerOpen(false)}
          onConfirm={(p) => {
            setPlace(p);
            setPickerOpen(false);
          }}
        />

        <Button title={editId ? 'Save changes' : 'Save entry'} onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  photoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  count: { fontSize: 12, color: colors.muted },
  photoRow: { paddingBottom: 18, gap: 10 },
  thumbWrap: { width: 120, height: 120 },
  thumb: { width: 120, height: 120, borderRadius: radius.md },
  removePhoto: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverTag: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  coverText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  addTile: {
    width: 120,
    height: 120,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { color: colors.primary, fontWeight: '600', fontSize: 12, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  locBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  locButtons: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  locText: { flex: 1, marginHorizontal: 10, fontSize: 14, color: colors.text },
});
