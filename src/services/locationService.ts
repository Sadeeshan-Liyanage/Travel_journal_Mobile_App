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

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

const USER_AGENT = 'TravelJournal/1.0 (student coursework app)';


async function searchWithNominatim(query: string): Promise<Coords | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${SEARCH_URL}?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Search failed (${res.status})`);
    const data = (await res.json()) as { lat: string; lon: string }[];
    if (data.length === 0) return null;
    return { latitude: parseFloat(data[0].lat), longitude: parseFloat(data[0].lon) };
  } finally {
    clearTimeout(timer);
  }
}



export async function searchPlace(query: string): Promise<Coords | null> {
  try {
    return await searchWithNominatim(query);
  } catch (firstError) {
    try {
      const results = await Location.geocodeAsync(query);
      if (results.length === 0) return null;
      return { latitude: results[0].latitude, longitude: results[0].longitude };
    } catch {
      throw firstError;
    }
  }
}




export async function getCoordsIfAllowed(ask = false): Promise<Coords | null> {
  let perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted && ask) perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) return null;

  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}
