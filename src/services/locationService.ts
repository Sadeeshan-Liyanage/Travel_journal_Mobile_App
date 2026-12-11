import * as Location from 'expo-location';
import { Place } from '../types';

export interface Coords {
  latitude: number;
  longitude: number;
}



export async function placeFromCoords(latitude: number, longitude: number): Promise<Place> {
  let address: string | null = null;
  try {
    const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geo) {
      address =
        [geo.name ?? geo.street, geo.city ?? geo.subregion, geo.country].filter(Boolean).join(', ') || null;
    }
  } catch {
    
    

  }
  return { latitude, longitude, address };
}

export async function getCurrentPlace(): Promise<Place> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) throw new Error('Location permission is required to pin a place.');

  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return placeFromCoords(pos.coords.latitude, pos.coords.longitude);
}



export async function searchPlace(query: string): Promise<Coords | null> {
  const results = await Location.geocodeAsync(query);
  if (results.length === 0) return null;
  return { latitude: results[0].latitude, longitude: results[0].longitude };
}
