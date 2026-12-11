import React, { useLayoutEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import Button from '../components/Button';
import Input from '../components/Input';
import LocationPickerModal from '../components/LocationPickerModal';
import { Place } from '../types';
import { pickPhoto, takePhoto } from '../services/imageService';
import { getCurrentPlace } from '../services/locationService';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'EntryForm'>;

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

export default function EntryFormScreen({ navigation, route }: Props) {
  const editId = route.params?.id;
  const { getEntry, addEntry, editEntry } = useEntries();
  const existing = editId ? getEntry(editId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [photo, setPhoto] = useState<string | null>(existing?.photoUri ?? null);
  const [place, setPlace] = useState<Place | null>(existing?.place ?? null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editId ? 'Edit entry' : 'New entry' });
  }, [navigation, editId]);

  const withPhoto = async (fn: () => Promise<string | null>) => {
    setPhotoBusy(true);
    try {
      const uri = await fn();
      if (uri) setPhoto(uri);
    } catch (e) {
      Alert.alert('Photo', messageOf(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const choosePhoto = () =>
    Alert.alert('Add photo', 'Where should the photo come from?', [
      { text: 'Camera', onPress: () => withPhoto(takePhoto) },
      { text: 'Gallery', onPress: () => withPhoto(pickPhoto) },
      { text: 'Cancel', style: 'cancel' },
    ]);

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
    setSaving(true);
    try {
      const input = {
        title: title.trim(),
        description: description.trim(),
        photoUri: photo,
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
        <Pressable onPress={choosePhoto} style={styles.photoBox} disabled={photoBusy}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.photo} />
          ) : (
            <View style={styles.photoEmpty}>
              <Ionicons name="camera-outline" size={34} color={colors.primary} />
              <Text style={styles.photoText}>{photoBusy ? 'Processing…' : 'Add a photo'}</Text>
            </View>
          )}
          {!!photo && (
            <Pressable style={styles.removePhoto} onPress={() => setPhoto(null)} hitSlop={8}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          )}
        </Pressable>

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
          <Button
            title="Choose on map"
            icon="map-outline"
            variant="outline"
            onPress={() => setPickerOpen(true)}
            style={{ flex: 1 }}
          />
          <Button
            title="My location"
            icon="navigate-outline"
            variant="outline"
            onPress={useMyLocation}
            loading={locBusy}
            style={{ flex: 1 }}
          />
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

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  photoBox: {
    height: 200,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    marginBottom: 18,
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoText: { color: colors.primary, fontWeight: '600', marginTop: 6 },
  removePhoto: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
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


