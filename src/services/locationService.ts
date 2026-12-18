import * as Location from 'expo-location';
import { Place } from '../types';

export interface Coords {
  latitude: number;
  longitude: number;
}

/** Turns coordinates into a Place with a readable address (address may be null when offline). */
export async function placeFromCoords(latitude: number, longitude: number): Promise<Place> {
  let address: string | null = null;
  try {
    const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geo) {
      address =
        [geo.name ?? geo.street, geo.city ?? geo.subregion, geo.country].filter(Boolean).join(', ') || null;
    }
  } catch {
    // Reverse geocoding can fail offline; coordinates are still saved.
  }
  return { latitude, longitude, address };
}

export type LocationErrorCode = 'permission' | 'blocked' | 'services-off' | 'unavailable';

/** Error with a code, so screens can show the right help (e.g. an "Open settings" button). */
export class LocationError extends Error {
  code: LocationErrorCode;
  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

async function ensurePermission() {
  let perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) {
    perm = await Location.requestForegroundPermissionsAsync();
  }
  if (!perm.granted) {
    throw perm.canAskAgain
      ? new LocationError('permission', 'Location permission was not given. Please allow it to use this feature.')
      : new LocationError('blocked', 'Location permission is blocked for this app. Open Settings and allow Location.');
  }
}

const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
  Promise.race<T>([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

/** Asks for permission if needed, checks GPS is on, then returns the phone's position. */
export async function getCurrentCoords(): Promise<Coords> {
  await ensurePermission();

  if (!(await Location.hasServicesEnabledAsync())) {
    throw new LocationError('services-off', 'Location (GPS) is turned off on your phone. Turn it on and try again.');
  }

  try {
    const pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 15000);
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    // fall back to the last position the phone knows about
    const last = await Location.getLastKnownPositionAsync();
    if (last) return { latitude: last.coords.latitude, longitude: last.coords.longitude };
    throw new LocationError('unavailable', 'Could not get your position. Check that GPS is on and try again.');
  }
}

export async function getCurrentPlace(): Promise<Place> {
  const c = await getCurrentCoords();
  return placeFromCoords(c.latitude, c.longitude);
}

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
// The public OpenStreetMap search service asks every app to identify itself.
const USER_AGENT = 'TravelJournal/1.0 (student coursework app)';

/** Place search through OpenStreetMap Nominatim: free, no API key. */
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

/**
 * Finds coordinates for a typed place name, e.g. "Sigiriya". Returns null when nothing is found.
 * Uses OpenStreetMap first; if that fails (offline, server busy) it tries the phone's own geocoder.
 */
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

/**
 * For the "distance from me" feature. With ask=false it stays silent and returns null when
 * permission has not been granted yet; with ask=true it shows the permission prompt.
 */
export async function getCoordsIfAllowed(ask = false): Promise<Coords | null> {
  if (!ask) {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
  }
  return getCurrentCoords();
}
