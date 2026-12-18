import { PermissionsAndroid, Platform } from 'react-native';
import * as Location from 'expo-location';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Place } from '../types';
import { encodePlusCode, shortPlusCode } from '../utils/plusCode';

export interface Coords {
  latitude: number;
  longitude: number;
}


export interface PlaceResult extends Coords {
  id: string;
  name: string;
  subtitle: string;
}



export type LocationErrorCode = 'permission' | 'blocked' | 'services-off' | 'unavailable';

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
  return perm;
}

const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
  Promise.race<T>([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);


export async function getCurrentCoords(): Promise<Coords> {
  const perm = await ensurePermission();


  let phoneSays: boolean | null = null;
  if (Platform.OS === 'android') {
    try {
      phoneSays =
        (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION)) ||
        (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION));
    } catch {
      phoneSays = null;
    }
  }
  const allowed = perm.granted || phoneSays === true;

  if (allowed && !(await Location.hasServicesEnabledAsync())) {
    throw new LocationError('services-off', 'Location (GPS) is turned off on your phone. Turn it on and try again.');
  }

  let reason = '';
  try {

    const pos = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 15000);
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch (e) {
    reason = e instanceof Error ? e.message : String(e);
    try {
      const last = await Location.getLastKnownPositionAsync();
      if (last) return { latitude: last.coords.latitude, longitude: last.coords.longitude };
    } catch {

    }
  }

  const details =
    `(permission: ${perm.status}, can ask again: ${perm.canAskAgain ? 'yes' : 'no'}, ` +
    `phone says: ${phoneSays === null ? 'unknown' : phoneSays ? 'allowed' : 'not allowed'}, ` +
    `running in: ${Constants.executionEnvironment}, error: ${reason})`;

  if (!allowed) {
    throw perm.canAskAgain
      ? new LocationError('permission', `Location permission was not given. Please allow it. ${details}`)
      : new LocationError(
          'blocked',
          `Location is blocked for the app that is running now. Tap Open settings and allow Location there. ${details}`,
        );
  }

  throw new LocationError('unavailable', `Could not get your position. ${details}`);
}



export async function getCoordsIfAllowed(ask = false): Promise<Coords | null> {
  if (!ask) {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
  }
  return getCurrentCoords();
}





const NOMINATIM = 'https://nominatim.openstreetmap.org';
const PHOTON = 'https://photon.komoot.io/api/';


const HEADERS = { 'User-Agent': 'TravelJournal/1.0 (student coursework app)', 'Accept-Language': 'en' };

async function fetchJson<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface Locality {
  locality?: string;
  country?: string;
}


async function lookupLocality(latitude: number, longitude: number): Promise<Locality> {
  try {
    const data = await fetchJson<{ address?: Record<string, string> }>(
      `${NOMINATIM}/reverse?format=jsonv2&zoom=16&addressdetails=1&lat=${latitude}&lon=${longitude}`,
    );
    const a = data.address ?? {};
    const locality =
      a.village || a.hamlet || a.town || a.city || a.suburb || a.neighbourhood || a.city_district || a.municipality || a.county;
    if (locality || a.country) return { locality, country: a.country };
  } catch {

  }
  try {
    const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geo) return { locality: geo.city ?? geo.district ?? geo.subregion ?? undefined, country: geo.country ?? undefined };
  } catch {

  }
  return {};
}



export async function placeFromCoords(latitude: number, longitude: number): Promise<Place> {
  const { locality, country } = await lookupLocality(latitude, longitude);
  const rest = [locality, country].filter(Boolean).join(', ');
  const address = rest ? `${shortPlusCode(latitude, longitude)}, ${rest}` : encodePlusCode(latitude, longitude, 11);
  return { latitude, longitude, address };
}

export async function getCurrentPlace(): Promise<Place> {
  const c = await getCurrentCoords();
  return placeFromCoords(c.latitude, c.longitude);
}





const BIAS = { lat: 7.8731, lon: 80.7718 };

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}


async function searchPhoton(query: string): Promise<PlaceResult[]> {
  const data = await fetchJson<{ features: PhotonFeature[] }>(
    `${PHOTON}?q=${encodeURIComponent(query)}&limit=8&lang=en&lat=${BIAS.lat}&lon=${BIAS.lon}`,
  );
  return data.features.map((f, i) => {
    const p = f.properties;
    const name = p.name || p.street || query;
    const parts = [p.locality, p.district, p.city, p.county, p.state, p.country].filter(
      (v, idx, all): v is string => !!v && v !== name && all.indexOf(v) === idx,
    );
    return {
      id: `photon-${p.osm_type ?? ''}${p.osm_id ?? i}`,
      name,
      subtitle: parts.join(', '),
      latitude: f.geometry.coordinates[1],
      longitude: f.geometry.coordinates[0],
    };
  });
}

async function searchNominatim(query: string): Promise<PlaceResult[]> {
  const data = await fetchJson<{ place_id: number; lat: string; lon: string; name?: string; display_name: string }[]>(
    `${NOMINATIM}/search?format=jsonv2&limit=8&viewbox=79.4,10.0,82.1,5.8&q=${encodeURIComponent(query)}`,
  );
  return data.map((r) => {
    const pieces = r.display_name.split(',').map((s) => s.trim());
    return {
      id: `nominatim-${r.place_id}`,
      name: r.name || pieces[0],
      subtitle: pieces.slice(1, 4).join(', '),
      latitude: parseFloat(r.lat),
      longitude: parseFloat(r.lon),
    };
  });
}



export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const [photon, nominatim] = await Promise.allSettled([searchPhoton(query), searchNominatim(query)]);

  if (photon.status === 'rejected' && nominatim.status === 'rejected') {
    throw photon.reason;
  }

  const merged = [
    ...(photon.status === 'fulfilled' ? photon.value : []),
    ...(nominatim.status === 'fulfilled' ? nominatim.value : []),
  ];


  const seen = new Set<string>();
  return merged
    .filter((r) => {
      const key = `${r.name.toLowerCase()}|${r.latitude.toFixed(2)}|${r.longitude.toFixed(2)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 10);
}
