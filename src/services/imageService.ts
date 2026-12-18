import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Photos are resized + compressed and stored as base64 data URIs inside the Firestore
 * document (Firebase Storage now needs a paid plan). 720px at 50% JPEG is roughly
 * 70-130 KB each, so up to 5 photos stay well under Firestore's 1 MB document limit.
 */
async function compress(uri: string, width = 720, quality = 0.5): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: quality, format: SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error('Could not process the image.');
  return `data:image/jpeg;base64,${result.base64}`;
}

export async function takePhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error('Camera permission is required to take a photo.');
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled) return null;
  return compress(res.assets[0].uri);
}

/** Lets the user select several photos at once (up to `limit`). */
export async function pickPhotos(limit: number): Promise<string[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Photo library permission is required to choose photos.');
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  if (res.canceled) return [];

  const out: string[] = [];
  for (const asset of res.assets.slice(0, limit)) {
    out.push(await compress(asset.uri)); // one at a time keeps memory usage low
  }
  return out;
}

/** Profile picture: square crop, 400px, small enough to keep in the profile document. */
export async function takeAvatar(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error('Camera permission is required to take a photo.');
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (res.canceled) return null;
  return compress(res.assets[0].uri, 400, 0.6);
}

export async function pickAvatar(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Photo library permission is required to choose a photo.');
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (res.canceled) return null;
  return compress(res.assets[0].uri, 400, 0.6);
}
