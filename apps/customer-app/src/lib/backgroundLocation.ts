// Haydovchi joylashuvi — ilova OCHIQ, YIG'ILGAN yoki ekran O'CHIQ bo'lsa ham ishlaydi.
//
// Qanday ishlaydi:
//  - Android "foreground service" ishga tushadi (bildirishnomalar panelida "Typhoon Driver: Online" turadi).
//  - Har ~5 soniyada GPS nuqta keladi -> handleLocation():
//      1) taksometr (safar davomida masofani sanaydi, telefonga saqlaydi),
//      2) bazaga joylashuvni yozadi (15 m yurganda yoki har 20 soniyada — "men shu yerdaman"),
//      3) ilova ochiq bo'lsa, ekrandagi xaritani yangilaydi.
//  - Shu sababli dispatch haydovchini "yangi joylashuvli" deb ko'radi va push xabar yetib boradi.

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, toPoint } from './supabase';

export const LOCATION_TASK = 'typhoon-driver-location';

const WRITE_MIN_METERS = 15; // shuncha yursa — darhol yozamiz
const WRITE_MAX_SECONDS = 20; // yurmasa ham — shuncha soniyada bir yozamiz
const MAX_ACCURACY_M = 50; // bundan noaniq GPS nuqtalarni hisobga olmaymiz
const MAX_JUMP_M = 500; // bitta qadamda bundan katta "sakrash" — GPS xatosi
const TRIP_KEY = 'typhoon.trip';

export type Coords = { latitude: number; longitude: number };
type Trip = { rideId: string; meters: number };
type Listener = (coords: Coords, tripMeters: number) => void;

let driverId: string | null = null;
let lastCoords: Coords | null = null;
let lastWrite: { coords: Coords; at: number } | null = null;
let trip: Trip | null = null;
let tripLoaded = false;
let listener: Listener | null = null;

export function setDriverId(id: string | null) {
  driverId = id;
  lastWrite = null;
}

export function setLocationListener(fn: Listener | null) {
  listener = fn;
}

export function getLastCoords(): Coords | null {
  return lastCoords;
}

// ---------------- Taksometr ----------------

// Safar "in_progress" bo'lganda chaqiriladi. Ilova qayta ochilsa — saqlangan masofani davom ettiradi.
export async function startTrip(rideId: string): Promise<number> {
  tripLoaded = true;
  if (trip?.rideId === rideId) return trip.meters;
  const saved = await loadTrip();
  trip = saved && saved.rideId === rideId ? saved : { rideId, meters: 0 };
  await saveTrip();
  return trip.meters;
}

// Safar "in_progress" emas — sanashni to'xtatamiz (saqlangan qiymat o'chmaydi).
export function pauseTrip() {
  tripLoaded = true;
  trip = null;
}

// Safar yakunlandi yoki bekor bo'ldi.
export async function clearTrip() {
  trip = null;
  tripLoaded = true;
  await AsyncStorage.removeItem(TRIP_KEY);
}

export function currentTripMeters(rideId: string): number {
  return trip?.rideId === rideId ? trip.meters : 0;
}

async function loadTrip(): Promise<Trip | null> {
  try {
    const raw = await AsyncStorage.getItem(TRIP_KEY);
    return raw ? (JSON.parse(raw) as Trip) : null;
  } catch {
    return null;
  }
}

async function saveTrip() {
  if (!trip) return;
  try {
    await AsyncStorage.setItem(TRIP_KEY, JSON.stringify(trip));
  } catch {
    // saqlanmasa ham sanash davom etadi
  }
}

// ---------------- Har bir GPS nuqta ----------------

export async function handleLocation(pos: Location.LocationObject) {
  const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  const accurate = (pos.coords.accuracy ?? 999) <= MAX_ACCURACY_M;

  // Ilova butunlay yopilib, faqat fon xizmati ishlayotgan bo'lsa — safarni xotiradan tiklaymiz
  if (!tripLoaded) {
    tripLoaded = true;
    if (!trip) trip = await loadTrip();
  }

  if (trip && lastCoords && accurate) {
    const step = distanceMeters(lastCoords, coords);
    if (step < MAX_JUMP_M) {
      trip.meters += step;
      saveTrip();
    }
  }

  if (!accurate && lastCoords) return; // noaniq nuqtani o'tkazib yuboramiz
  lastCoords = coords;
  listener?.(coords, trip?.meters ?? 0);
  await writeLocation(coords, false);
}

// Bazaga yozish (tez-tez yozmaslik uchun cheklangan). force=true — darhol yozadi.
export async function writeLocation(coords: Coords, force: boolean) {
  let id = driverId;
  if (!id) {
    const { data } = await supabase.auth.getSession();
    id = data.session?.user.id ?? null;
    driverId = id;
  }
  if (!id) return;

  const now = Date.now();
  if (
    !force &&
    lastWrite &&
    distanceMeters(lastWrite.coords, coords) < WRITE_MIN_METERS &&
    now - lastWrite.at < WRITE_MAX_SECONDS * 1000
  ) {
    return;
  }
  lastWrite = { coords, at: now };
  const { error } = await supabase
    .from('drivers')
    .update({ location: toPoint(coords.latitude, coords.longitude), location_updated_at: new Date(now).toISOString() })
    .eq('id', id);
  if (error) lastWrite = null; // keyingi nuqtada qayta urinamiz
}

// ---------------- Fon xizmati ----------------

// "Har doim ruxsat" (Allow all the time) bormi / so'rash
export async function hasBackgroundPermission(): Promise<boolean> {
  const { status } = await Location.getBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function startBackgroundUpdates() {
  await stopBackgroundUpdates();
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5000,
    distanceInterval: 0, // turgan joyda ham nuqta kelsin (heartbeat)
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Typhoon: Online (haydovchi)',
      notificationBody: "Buyurtmalarni qabul qilyapsiz. To'xtatish uchun ilovada Offline bosing.",
      notificationColor: '#D4AF37',
      killServiceOnDestroy: false,
    },
  });
}

export async function stopBackgroundUpdates() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }
  } catch {
    // ishlamayotgan bo'lsa — hech narsa qilmaymiz
  }
}

export async function isBackgroundRunning(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  } catch {
    return false;
  }
}

// Bu funksiya fayl yuklanganda (ilova ishga tushganda) ro'yxatdan o'tishi SHART.
TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const { locations } = data as { locations: Location.LocationObject[] };
  for (const loc of locations ?? []) {
    await handleLocation(loc);
  }
});

// Ikki nuqta orasidagi masofa (metr) — Haversine
export function distanceMeters(a: Coords, b: Coords): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
