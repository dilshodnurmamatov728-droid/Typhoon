import { Component, ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { supabase, supabaseConfigError, toPoint } from './src/lib/supabase';
import CarView from './src/components/CarView';

// Ilova ochiq bo'lganda ham bildirishnoma ko'rinsin
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Push uchun telefonni ro'yxatdan o'tkazadi va tokenni profilga yozadi.
// Server (009_ride_push.sql) shu token orqali "Haydovchi yetib keldi" kabi xabarlarni yuboradi.
async function registerForPush(uid: string) {
  try {
    if (!Device.isDevice) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('ride', {
        name: 'Safar holati',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 300, 150, 300],
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return; // ruxsat bermasa ham ilova ishlayveradi (faqat ochiq holatda ko'radi)
    const projectId =
      (Constants.expoConfig as any)?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.from('profiles').update({ push_token: token }).eq('id', uid);
  } catch (e) {
    console.warn("Push ro'yxatdan o'tmadi", e);
  }
}

// Typhoon ranglari: qora, oq, oltin
const COLORS = {
  black: '#0B0B0C',
  card: '#151517',
  border: '#2A2A2E',
  gold: '#D4AF37',
  white: '#FFFFFF',
  gray: '#9A9A9F',
  green: '#2ECC71',
};

// Qorako'l markazi (taxminiy). GPS ishlamasa, xarita shu yerdan ochiladi.
const QORAKOL: Region = {
  latitude: 39.5275,
  longitude: 63.8536,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};
const STREET_ZOOM = { latitudeDelta: 0.004, longitudeDelta: 0.004 };

type Coords = { latitude: number; longitude: number };
type PermissionState = 'loading' | 'granted' | 'denied' | 'blocked';
type RideStatus =
  | 'searching'
  | 'accepted'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_driver';
type Ride = {
  id: string;
  status: RideStatus;
  driver_id: string | null;
  price_uzs?: number | null;
  distance_m?: number | null;
  cancel_reason?: string | null;
  pickup_lat?: number | null;
  pickup_lng?: number | null;
};
type Tariff = {
  base_fare_uzs: number;
  day_per_km_uzs: number;
  night_per_km_uzs: number;
  night_start_hour: number;
  night_end_hour: number;
  min_fare_uzs: number;
  round_to_uzs: number;
};
type DriverInfo = {
  car_model: string | null;
  car_color: string | null;
  plate_number: string | null;
  location_lat: number | null;
  location_lng: number | null;
  name: string | null;
  phone: string | null;
  photo_url: string | null; // mashinaning haqiqiy rasmi (vaqtinchalik xavfsiz havola)
};

type HistoryItem = {
  id: string;
  status: RideStatus;
  created_at: string;
  pickup_address: string | null;
  price_uzs: number | null;
  distance_m: number | null;
  cancel_reason: string | null;
};

const ACTIVE_STATUSES: RideStatus[] = ['searching', 'accepted', 'arrived', 'in_progress'];
const RIDE_FIELDS = 'id, status, driver_id, price_uzs, distance_m, cancel_reason, pickup_lat, pickup_lng';

function MainApp() {
  const mapRef = useRef<MapView>(null);
  const geocodeRequestId = useRef(0);
  const prevDriverRef = useRef<string | null>(null);

  // --- xarita va joylashuv ---
  const [permission, setPermission] = useState<PermissionState>('loading');
  const [pickup, setPickup] = useState<Coords | null>(null);
  const [address, setAddress] = useState('');
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [mapMoving, setMapMoving] = useState(false);
  const [locating, setLocating] = useState(false);

  // --- foydalanuvchi va buyurtma ---
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ full_name: string | null; phone: string | null }>({
    full_name: null,
    phone: null,
  });
  const [askProfile, setAskProfile] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('+998');
  const [note, setNote] = useState('');
  const [ride, setRide] = useState<Ride | null>(null);
  const [driver, setDriver] = useState<DriverInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [tariff, setTariff] = useState<Tariff | null>(null);
  const [rateRide, setRateRide] = useState<{ id: string; price: number; km: string } | null>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [history, setHistory] = useState<HistoryItem[] | null>(null); // null = tarix yopiq
  // Borish manzili (ixtiyoriy): 'pickup' — olib ketish nuqtasi tanlanmoqda, 'destination' — qayerga
  const [step, setStep] = useState<'pickup' | 'destination'>('pickup');
  const [fixedPickup, setFixedPickup] = useState<{ coords: Coords; address: string } | null>(null);
  const [destination, setDestination] = useState<Coords | null>(null);
  const [destAddress, setDestAddress] = useState('');

  useEffect(() => {
    locateMe();
    signIn();
  }, []);

  // Tarifni bir marta yuklaymiz (narx haqida ma'lumot uchun)
  useEffect(() => {
    if (!userId) return;
    supabase
      .from('tariffs')
      .select('base_fare_uzs, day_per_km_uzs, night_per_km_uzs, night_start_hour, night_end_hour, min_fare_uzs, round_to_uzs')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => data && setTariff(data as Tariff));
  }, [userId]);

  // 1) Mijozni avtomatik tanib olish (pilotda SMS va parol yo'q)
  async function signIn() {
    try {
      const { data } = await supabase.auth.getSession();
      let uid = data.session?.user.id ?? null;
      if (!uid) {
        const { data: anon, error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
        uid = anon.user?.id ?? null;
      }
      setUserId(uid);
      if (!uid) return;

      const { data: p } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id', uid)
        .maybeSingle();
      if (p) setProfile(p);
      // Avval buyurtma bergan mijoz: push tokenini yangilab qo'yamiz
      if (p?.phone) registerForPush(uid);

      // Ilova yopilib ochilsa, tugallanmagan buyurtmani qayta tiklaymiz
      const { data: active } = await supabase
        .from('rides')
        .select(RIDE_FIELDS)
        .eq('customer_id', uid)
        .in('status', ACTIVE_STATUSES)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (active) setRide(active as Ride);
    } catch (e: any) {
      Alert.alert('Serverga ulanib bo\'lmadi', e?.message ?? 'Internetni tekshiring.');
    }
  }

  // 2) Buyurtma holatini jonli kuzatish (Realtime)
  useEffect(() => {
    if (!ride?.id) return;
    const channel = supabase
      .channel(`ride-${ride.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rides', filter: `id=eq.${ride.id}` },
        (payload) => setRide(payload.new as Ride)
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ride?.id]);

  // Ilova fonda bo'lganda Realtime xabarlari yo'qolishi mumkin.
  // Foydalanuvchi qaytganda (yoki push'ni bosganda) buyurtma holatini serverdan qayta o'qiymiz.
  useEffect(() => {
    if (!ride?.id) return;
    const rideId = ride.id;
    const refresh = async () => {
      const { data } = await supabase.from('rides').select(RIDE_FIELDS).eq('id', rideId).maybeSingle();
      if (data) setRide(data as Ride);
    };
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    const tap = Notifications.addNotificationResponseReceivedListener(() => refresh());
    return () => {
      sub.remove();
      tap.remove();
    };
  }, [ride?.id]);

  // 3) Haydovchi biriktirilganda uning ma'lumoti va jonli joylashuvi
  useEffect(() => {
    const driverId = ride?.driver_id;
    if (!driverId) {
      setDriver(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const [{ data: d }, { data: p }] = await Promise.all([
        supabase
          .from('drivers')
          .select('car_model, car_color, plate_number, car_photo_path, location_lat, location_lng')
          .eq('id', driverId)
          .maybeSingle(),
        supabase.from('profiles').select('full_name, phone').eq('id', driverId).maybeSingle(),
      ]);
      if (cancelled || !d) return;
      const { car_photo_path, ...info } = d as any;
      setDriver({ ...info, name: p?.full_name ?? null, phone: p?.phone ?? null, photo_url: null });
      // Mashina rasmi: faqat faol safar davomida ochiladigan, 1 soatlik havola
      if (car_photo_path) {
        const { data: signed } = await supabase.storage.from('car-photos').createSignedUrl(car_photo_path, 3600);
        if (!cancelled && signed?.signedUrl) {
          setDriver((prev) => (prev ? { ...prev, photo_url: signed.signedUrl } : prev));
        }
      }
    })();

    const channel = supabase
      .channel(`driver-${driverId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'drivers', filter: `id=eq.${driverId}` },
        (payload) => {
          const n = payload.new as any;
          setDriver((prev) =>
            prev ? { ...prev, location_lat: n.location_lat, location_lng: n.location_lng } : prev
          );
        }
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [ride?.driver_id]);

  // Haydovchi yo'lda bekor qilsa: buyurtma qayta qidiruvga tushadi
  useEffect(() => {
    if (ride?.status === 'searching' && prevDriverRef.current) {
      Alert.alert('Haydovchi bekor qildi', 'Sizga boshqa eng yaqin haydovchi qidirilmoqda.');
    }
    prevDriverRef.current = ride?.driver_id ?? null;
  }, [ride?.status, ride?.driver_id]);

  // Yakuniy holatlar uchun xabar
  useEffect(() => {
    if (!ride) return;
    if (ride.status === 'no_driver') {
      Alert.alert('Haydovchi topilmadi', "Hozir yaqin atrofda bo'sh haydovchi yo'q. Birozdan keyin qayta urinib ko'ring.");
      setRide(null);
    } else if (ride.status === 'completed') {
      // Safar tugadi: to'lov summasi va haydovchini baholash ekrani
      setRateRide({ id: ride.id, price: ride.price_uzs ?? 0, km: ((ride.distance_m ?? 0) / 1000).toFixed(1) });
      setStars(5);
      setComment('');
      setRide(null);
    } else if (ride.status === 'cancelled') {
      if (ride.cancel_reason === 'Mijoz chiqmadi') {
        Alert.alert('Buyurtma yopildi', 'Haydovchi sizni kutdi, lekin siz chiqmadingiz.');
      }
      setRide(null);
    }
  }, [ride?.status]);

  // --- Joylashuv ---
  async function locateMe() {
    setLocating(true);
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermission(canAskAgain ? 'denied' : 'blocked');
        return;
      }
      setPermission('granted');
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setAccuracy(position.coords.accuracy ?? null);
      setPickup(coords);
      lookupAddress(coords);
      mapRef.current?.animateToRegion({ ...coords, ...STREET_ZOOM }, 800);
    } catch {
      Alert.alert('Joylashuv aniqlanmadi', "GPS yoqilganini tekshiring yoki ochiq joyga chiqib qayta urinib ko'ring.");
    } finally {
      setLocating(false);
    }
  }

  async function lookupAddress(coords: Coords, setText: (t: string) => void = setAddress) {
    const requestId = ++geocodeRequestId.current;
    setText('');
    try {
      const results = await Location.reverseGeocodeAsync(coords);
      if (requestId !== geocodeRequestId.current) return;
      const place = results[0];
      if (!place) return;
      setText([place.street, place.streetNumber, place.district, place.city].filter(Boolean).join(', '));
    } catch {
      // manzil topilmasa ham haydovchi aniq nuqtaga keladi
    }
  }

  function handleRegionChangeComplete(region: Region) {
    setMapMoving(false);
    if (ride) return; // buyurtma ketgandan keyin pickup o'zgarmaydi
    const coords = { latitude: region.latitude, longitude: region.longitude };
    if (step === 'destination') {
      setDestination(coords);
      lookupAddress(coords, setDestAddress);
      return;
    }
    setPickup(coords);
    lookupAddress(coords);
  }

  // --- Borish manzili ---
  function startDestination() {
    if (!pickup) return;
    setFixedPickup({ coords: pickup, address });
    setDestination(null);
    setDestAddress('');
    setStep('destination');
    // Xaritani biroz uzoqlashtiramiz — manzil odatda yaqin atrofda
    mapRef.current?.animateToRegion({ ...pickup, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 600);
  }

  function backToPickup() {
    const p = fixedPickup;
    setStep('pickup');
    setDestination(null);
    setDestAddress('');
    if (p) {
      setPickup(p.coords);
      setAddress(p.address);
      mapRef.current?.animateToRegion({ ...p.coords, ...STREET_ZOOM }, 600);
    }
    setFixedPickup(null);
  }

  function resetOrderForm() {
    setStep('pickup');
    setFixedPickup(null);
    setDestination(null);
    setDestAddress('');
  }

  // --- Buyurtma ---
  async function handleOrder() {
    const from = step === 'destination' && fixedPickup ? fixedPickup.coords : pickup;
    const fromAddress = step === 'destination' && fixedPickup ? fixedPickup.address : address;
    const to = step === 'destination' ? destination : null;
    if (!from || !userId) return;
    if (!profile.phone) {
      setNameInput(profile.full_name ?? '');
      setAskProfile(true);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from('rides')
      .insert({
        customer_id: userId,
        pickup: toPoint(from.latitude, from.longitude),
        pickup_address: fromAddress || null,
        pickup_note: note.trim() || null,
        destination: to ? toPoint(to.latitude, to.longitude) : null,
        destination_address: to ? destAddress || null : null,
      })
      .select(RIDE_FIELDS)
      .single();
    setBusy(false);
    if (error) {
      Alert.alert('Buyurtma yuborilmadi', error.message);
      return;
    }
    setRide(data as Ride);
    resetOrderForm();
    // Birinchi buyurtmada bildirishnomaga ruxsat so'raladi (keyingi safar shunchaki token yangilanadi)
    registerForPush(userId);
  }

  // --- Safarlar tarixi ---
  async function openHistory() {
    if (!userId) return;
    setBusy(true);
    const { data, error } = await supabase
      .from('rides')
      .select('id, status, created_at, pickup_address, price_uzs, distance_m, cancel_reason')
      .eq('customer_id', userId)
      .not('status', 'in', '(searching,accepted,arrived,in_progress)')
      .order('created_at', { ascending: false })
      .limit(20);
    setBusy(false);
    if (error) {
      Alert.alert('Tarix yuklanmadi', error.message);
      return;
    }
    setHistory((data ?? []) as HistoryItem[]);
  }

  async function saveProfile() {
    const phone = phoneInput.replace(/\s/g, '');
    if (!/^\+998\d{9}$/.test(phone)) {
      Alert.alert("Telefon raqam noto'g'ri", 'Masalan: +998901234567');
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nameInput.trim() || null, phone })
      .eq('id', userId!);
    setBusy(false);
    if (error) {
      Alert.alert('Saqlanmadi', error.message);
      return;
    }
    setProfile({ full_name: nameInput.trim() || null, phone });
    setAskProfile(false);
  }

  async function submitRating() {
    if (!rateRide) return;
    setBusy(true);
    const { error } = await supabase.rpc('rate_ride', {
      p_ride_id: rateRide.id,
      p_stars: stars,
      p_comment: comment.trim() || null,
    });
    setBusy(false);
    if (error) Alert.alert('Baho yuborilmadi', error.message);
    setRateRide(null);
  }

  function confirmCancel() {
    if (!ride) return;
    Alert.alert('Buyurtmani bekor qilasizmi?', undefined, [
      { text: "Yo'q", style: 'cancel' },
      {
        text: 'Ha, bekor qilish',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.rpc('cancel_ride', {
            p_ride_id: ride.id,
            p_reason: 'Mijoz bekor qildi',
          });
          if (error) Alert.alert('Xato', error.message);
          else setRide(null);
        },
      },
    ]);
  }

  // --- Ko'rinish ---
  const driverCoords =
    driver?.location_lat != null && driver?.location_lng != null
      ? { latitude: driver.location_lat, longitude: driver.location_lng }
      : null;

  // Haydovchi qancha vaqtda yetib keladi (taxminiy: to'g'ri chiziq × 1.3, shaharda ~25 km/soat)
  const pickupForEta =
    ride?.pickup_lat != null && ride?.pickup_lng != null
      ? { latitude: ride.pickup_lat, longitude: ride.pickup_lng }
      : pickup;
  let etaText: string | null = null;
  if (driverCoords && pickupForEta) {
    const roadMeters = distanceMeters(driverCoords, pickupForEta) * ROAD_FACTOR;
    const minutes = Math.max(1, Math.ceil(roadMeters / CITY_METERS_PER_MIN));
    etaText = roadMeters < 80 ? 'Haydovchi yetib kelmoqda' : `≈ ${minutes} daqiqada keladi · ${formatKm(roadMeters)}`;
  }

  // Borish manzili tanlansa: taxminiy masofa va narx oralig'i
  let tripEstimate: { km: string; low: number; high: number } | null = null;
  if (step === 'destination' && fixedPickup && destination && tariff) {
    const meters = distanceMeters(fixedPickup.coords, destination) * ROAD_FACTOR;
    tripEstimate = {
      km: (meters / 1000).toFixed(1),
      low: estimateFare(meters * 0.9, tariff),
      high: estimateFare(meters * 1.15, tariff),
    };
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style={satellite ? 'light' : 'dark'} />

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={QORAKOL}
        mapType={satellite ? 'hybrid' : 'standard'}
        showsUserLocation={permission === 'granted'}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        scrollEnabled={!ride}
        onRegionChange={() => setMapMoving(true)}
        onRegionChangeComplete={handleRegionChangeComplete}
      >
        {step === 'destination' && fixedPickup && !ride && (
          <Marker coordinate={fixedPickup.coords} title="Olib ketish joyi" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.fromMarker}>
              <View style={styles.pinDot} />
            </View>
          </Marker>
        )}
        {driverCoords && (
          <Marker coordinate={driverCoords} title="Haydovchi">
            <View style={styles.carMarker}>
              <Text style={styles.carMarkerText}>🚕</Text>
            </View>
          </Marker>
        )}
      </MapView>

      {/* Markazdagi pin */}
      <View pointerEvents="none" style={styles.pinWrapper}>
        <View style={[styles.pin, mapMoving && !ride && styles.pinLifted]}>
          <View style={[styles.pinHead, step === 'destination' && !ride && styles.pinHeadDest]}>
            <View style={styles.pinDot} />
          </View>
          <View style={styles.pinStem} />
        </View>
        <View style={styles.pinShadow} />
      </View>

      <View style={styles.topBar}>
        <Text style={styles.brand}>TYPHOON</Text>
        <View style={styles.chipRow}>
          {!ride && !rateRide && history === null && (
            <Pressable style={styles.chip} onPress={openHistory} disabled={busy}>
              <Text style={styles.chipText}>Tarix</Text>
            </Pressable>
          )}
          <Pressable style={styles.chip} onPress={() => setSatellite((s) => !s)}>
            <Text style={styles.chipText}>{satellite ? 'Xarita' : 'Sputnik'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sheet}>
        {history !== null ? (
          <>
            <Text style={styles.label}>SAFARLARIM</Text>
            {history.length === 0 ? (
              <Text style={styles.subtitle}>Hali safarlar yo'q.</Text>
            ) : (
              <ScrollView style={styles.historyList}>
                {history.map((h) => (
                  <View key={h.id} style={styles.historyItem}>
                    <View style={styles.historyRow}>
                      <Text style={styles.historyDate}>{formatDate(h.created_at)}</Text>
                      <Text style={[styles.historyStatus, h.status === 'completed' && { color: COLORS.green }]}>
                        {STATUS_TEXT[h.status]}
                      </Text>
                    </View>
                    <Text style={styles.historyAddress} numberOfLines={1}>
                      {h.pickup_address ?? 'Manzil xaritada'}
                    </Text>
                    {h.status === 'completed' ? (
                      <Text style={styles.subtitle}>
                        {formatSum(h.price_uzs ?? 0)} · {((h.distance_m ?? 0) / 1000).toFixed(1)} km
                      </Text>
                    ) : h.cancel_reason ? (
                      <Text style={styles.subtitle} numberOfLines={1}>{h.cancel_reason}</Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            )}
            <Pressable style={styles.secondaryButtonWide} onPress={() => setHistory(null)}>
              <Text style={styles.secondaryButtonText}>Yopish</Text>
            </Pressable>
          </>
        ) : rateRide ? (
          <>
            <Text style={styles.label}>SAFAR YAKUNLANDI</Text>
            <Text style={styles.title}>
              To'lov: {formatSum(rateRide.price)} (naqd)
            </Text>
            <Text style={styles.subtitle}>Masofa: {rateRide.km} km · Haydovchini baholang</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setStars(n)} hitSlop={8}>
                  <Text style={[styles.star, n <= stars && styles.starActive]}>★</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Izoh (ixtiyoriy)"
              placeholderTextColor={COLORS.gray}
              value={comment}
              onChangeText={setComment}
              maxLength={200}
            />
            <View style={styles.row}>
              <Pressable style={styles.secondaryButton} onPress={() => setRateRide(null)}>
                <Text style={styles.secondaryButtonText}>O'tkazib yuborish</Text>
              </Pressable>
              <Pressable style={[styles.primaryButton, styles.flex]} onPress={submitRating} disabled={busy}>
                <Text style={styles.primaryButtonText}>Baholash</Text>
              </Pressable>
            </View>
          </>
        ) : permission === 'denied' || permission === 'blocked' ? (
          <>
            <Text style={styles.title}>Joylashuvga ruxsat kerak</Text>
            <Text style={styles.subtitle}>
              Haydovchi sizni aniq topishi uchun ilovaga joylashuvdan foydalanishga ruxsat bering.
            </Text>
            <Pressable
              style={styles.primaryButton}
              onPress={permission === 'blocked' ? () => Linking.openSettings() : locateMe}
            >
              <Text style={styles.primaryButtonText}>
                {permission === 'blocked' ? 'Sozlamalarni ochish' : 'Ruxsat berish'}
              </Text>
            </Pressable>
          </>
        ) : askProfile ? (
          // Birinchi buyurtmada: ism va telefon (haydovchi qo'ng'iroq qilishi uchun)
          <>
            <Text style={styles.label}>Birinchi buyurtma</Text>
            <Text style={styles.title}>Haydovchi siz bilan bog'lanishi uchun</Text>
            <TextInput
              style={styles.input}
              placeholder="Ismingiz"
              placeholderTextColor={COLORS.gray}
              value={nameInput}
              onChangeText={setNameInput}
            />
            <TextInput
              style={styles.input}
              placeholder="+998901234567"
              placeholderTextColor={COLORS.gray}
              keyboardType="phone-pad"
              value={phoneInput}
              onChangeText={setPhoneInput}
            />
            <View style={styles.row}>
              <Pressable style={styles.secondaryButton} onPress={() => setAskProfile(false)}>
                <Text style={styles.secondaryButtonText}>Orqaga</Text>
              </Pressable>
              <Pressable style={[styles.primaryButton, styles.flex]} onPress={saveProfile} disabled={busy}>
                <Text style={styles.primaryButtonText}>Saqlash</Text>
              </Pressable>
            </View>
          </>
        ) : ride?.status === 'searching' ? (
          <>
            <Text style={styles.label}>BUYURTMA YUBORILDI</Text>
            <View style={styles.row}>
              <ActivityIndicator color={COLORS.gold} />
              <Text style={[styles.title, styles.flex]}>Eng yaqin haydovchi qidirilmoqda...</Text>
            </View>
            <Pressable style={styles.secondaryButtonWide} onPress={confirmCancel}>
              <Text style={styles.secondaryButtonText}>Bekor qilish</Text>
            </Pressable>
          </>
        ) : ride && driver ? (
          <>
            <Text style={styles.label}>
              {ride.status === 'accepted'
                ? 'HAYDOVCHI YO\'LDA'
                : ride.status === 'arrived'
                  ? 'HAYDOVCHI YETIB KELDI'
                  : 'SAFAR DAVOM ETMOQDA'}
            </Text>
            {ride.status === 'accepted' && etaText && <Text style={styles.eta}>{etaText}</Text>}
            {/* Mashina modeli va rangi so'z bilan emas, rasmda ko'rinadi */}
            <View style={styles.carBox}>
              <CarView model={driver.car_model} color={driver.car_color} photoUrl={driver.photo_url} />
              {driver.plate_number && (
                <View style={styles.plate}>
                  <Text style={styles.plateText}>{driver.plate_number}</Text>
                </View>
              )}
            </View>
            <Text style={styles.subtitle}>{driver.name ?? 'Haydovchi'}</Text>
            <View style={styles.row}>
              {driver.phone && (
                <Pressable
                  style={[styles.primaryButton, styles.flex]}
                  onPress={() => Linking.openURL(`tel:${driver.phone}`)}
                >
                  <Text style={styles.primaryButtonText}>Qo'ng'iroq</Text>
                </Pressable>
              )}
              {ride.status !== 'in_progress' && (
                <Pressable style={styles.secondaryButton} onPress={confirmCancel}>
                  <Text style={styles.secondaryButtonText}>Bekor qilish</Text>
                </Pressable>
              )}
            </View>
          </>
        ) : ride ? (
          <ActivityIndicator color={COLORS.gold} />
        ) : step === 'destination' ? (
          <>
            <Text style={styles.label}>Qayerga borasiz?</Text>
            <Text style={styles.title} numberOfLines={2}>
              {mapMoving ? 'Nuqtani tanlang...' : destAddress || 'Pin turgan joy (xaritani surib tanlang)'}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              Qayerdan: {fixedPickup?.address || 'tanlangan nuqta'}
            </Text>
            {tripEstimate && !mapMoving && (
              <Text style={styles.estimate}>
                ≈ {tripEstimate.km} km · taxminan {formatSum(tripEstimate.low)}–{formatSum(tripEstimate.high)}
              </Text>
            )}
            <Text style={styles.subtitle}>Yakuniy narx taksometr bo'yicha hisoblanadi · naqd</Text>
            <View style={styles.row}>
              <Pressable style={styles.secondaryButton} onPress={backToPickup} disabled={busy}>
                <Text style={styles.secondaryButtonText}>Orqaga</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryButton, styles.flex, (!destination || mapMoving || busy || !userId) && styles.disabled]}
                onPress={handleOrder}
                disabled={!destination || mapMoving || busy || !userId}
              >
                {busy ? (
                  <ActivityIndicator color={COLORS.black} />
                ) : (
                  <Text style={styles.primaryButtonText}>Taxi chaqirish</Text>
                )}
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.label}>Qayerdan olib ketamiz?</Text>
            <Text style={styles.title} numberOfLines={2}>
              {mapMoving ? 'Nuqtani tanlang...' : address || 'Pin turgan joy (xaritani surib aniqlashtiring)'}
            </Text>
            {pickup && (
              <Text style={styles.subtitle}>
                {pickup.latitude.toFixed(6)}, {pickup.longitude.toFixed(6)}
                {accuracy != null ? `  ·  GPS aniqligi ±${Math.round(accuracy)} m` : ''}
              </Text>
            )}
            {tariff && (
              <Text style={styles.subtitle}>
                Narx: {tariff.base_fare_uzs} so'm + 1 km uchun {tariff.day_per_km_uzs} so'm (kechasi{' '}
                {tariff.night_per_km_uzs}) · naqd
              </Text>
            )}
            <TextInput
              style={styles.input}
              placeholder="Izoh (ixtiyoriy): masalan, ko'k darvoza oldida"
              placeholderTextColor={COLORS.gray}
              value={note}
              onChangeText={setNote}
              maxLength={120}
            />
            <Pressable
              style={[styles.secondaryButtonWide, (!pickup || mapMoving) && styles.disabled]}
              onPress={startDestination}
              disabled={!pickup || mapMoving}
            >
              <Text style={styles.secondaryButtonText}>Qayerga? (ixtiyoriy) — narxni bilish</Text>
            </Pressable>
            <View style={styles.row}>
              <Pressable style={styles.secondaryButton} onPress={locateMe} disabled={locating}>
                {locating ? (
                  <ActivityIndicator color={COLORS.gold} />
                ) : (
                  <Text style={styles.secondaryButtonText}>Mening joyim</Text>
                )}
              </Pressable>
              <Pressable
                style={[styles.primaryButton, styles.flex, (!pickup || mapMoving || busy || !userId) && styles.disabled]}
                onPress={handleOrder}
                disabled={!pickup || mapMoving || busy || !userId}
              >
                {busy ? (
                  <ActivityIndicator color={COLORS.black} />
                ) : (
                  <Text style={styles.primaryButtonText}>Taxi chaqirish</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

// Sozlamada xato bo'lsa — yopilib qolish o'rniga sababini ko'rsatamiz
export default function App() {
  if (supabaseConfigError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B0B0C', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#D4AF37', fontSize: 18, fontWeight: '800', marginBottom: 12 }}>Sozlama xatosi</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 15 }}>{supabaseConfigError}</Text>
      </View>
    );
  }
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}

// Kutilmagan xato bo'lsa ilova yopilib qolmasdan, xato matnini ekranda ko'rsatadi
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: '#0B0B0C', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#D4AF37', fontSize: 18, fontWeight: '800', marginBottom: 12 }}>Xato yuz berdi</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 14 }} selectable>
            {String(this.state.error?.message ?? this.state.error)}
          </Text>
          <Text style={{ color: '#9A9A9F', fontSize: 12, marginTop: 12 }}>
            Shu ekranni screenshot qilib dasturchiga yuboring.
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const STATUS_TEXT: Record<RideStatus, string> = {
  searching: 'Qidirilmoqda',
  accepted: 'Haydovchi yo\'lda',
  arrived: 'Haydovchi keldi',
  in_progress: 'Safarda',
  completed: 'Yakunlandi',
  cancelled: 'Bekor qilindi',
  no_driver: 'Haydovchi topilmadi',
};

// Shahar yo'llari to'g'ri chiziqdan ~30% uzunroq; o'rtacha tezlik ~25 km/soat (taxminiy qiymatlar)
const ROAD_FACTOR = 1.3;
const CITY_METERS_PER_MIN = 25000 / 60;

function estimateFare(meters: number, t: Tariff): number {
  const hour = (new Date().getUTCHours() + 5) % 24; // Toshkent vaqti (UTC+5)
  const night = hour >= t.night_start_hour || hour < t.night_end_hour;
  const perKm = night ? t.night_per_km_uzs : t.day_per_km_uzs;
  const raw = Math.round((t.base_fare_uzs + (meters / 1000) * perKm) / t.round_to_uzs) * t.round_to_uzs;
  return Math.max(t.min_fare_uzs, raw);
}

function distanceMeters(a: Coords, b: Coords): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatKm(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatSum(uzs: number): string {
  return `${uzs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

// "24.11 · 18:05" (Toshkent vaqti, UTC+5)
function formatDate(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
  const p = (n: number) => n.toString().padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)} · ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

const PIN_HEAD = 34;
const PIN_STEM = 14;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },

  pinWrapper: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: PIN_HEAD,
    marginLeft: -PIN_HEAD / 2,
    marginTop: -(PIN_HEAD + PIN_STEM),
    alignItems: 'center',
  },
  pin: { alignItems: 'center' },
  pinLifted: { transform: [{ translateY: -10 }] },
  pinHead: {
    width: PIN_HEAD,
    height: PIN_HEAD,
    borderRadius: PIN_HEAD / 2,
    backgroundColor: COLORS.black,
    borderWidth: 3,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.gold },
  // "Qayerga?" bosqichida markaziy pin oq hoshiyali bo'ladi — olib ketish nuqtasidan farqlash uchun
  pinHeadDest: { borderColor: COLORS.white, backgroundColor: COLORS.gold },
  fromMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.black,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eta: { color: COLORS.gold, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  estimate: { color: COLORS.gold, fontSize: 17, fontWeight: '700', marginTop: 4 },
  pinStem: { width: 3, height: PIN_STEM, backgroundColor: COLORS.black },
  pinShadow: { width: 10, height: 4, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.35)', marginTop: -2 },

  carMarker: {
    backgroundColor: COLORS.black,
    borderColor: COLORS.gold,
    borderWidth: 2,
    borderRadius: 16,
    padding: 4,
  },
  carMarkerText: { fontSize: 18 },

  topBar: {
    position: 'absolute',
    top: 52,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 4,
    backgroundColor: COLORS.black,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
  chip: {
    backgroundColor: COLORS.black,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  chipText: { color: COLORS.white, fontWeight: '600' },
  chipRow: { flexDirection: 'row', gap: 8 },

  carBox: { alignItems: 'center', gap: 6, marginVertical: 2 },
  plate: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.black,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  plateText: { color: COLORS.black, fontSize: 17, fontWeight: '800', letterSpacing: 1 },

  historyList: { maxHeight: 340 },
  historyItem: { borderBottomWidth: 1, borderColor: COLORS.border, paddingVertical: 10, gap: 2 },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  historyDate: { color: COLORS.gray, fontSize: 13 },
  historyStatus: { color: COLORS.gray, fontSize: 13, fontWeight: '700' },
  historyAddress: { color: COLORS.white, fontSize: 15, fontWeight: '600' },

  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    paddingBottom: 34,
    gap: 8,
  },
  label: { color: COLORS.gold, fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },
  title: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  subtitle: { color: COLORS.gray, fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.white,
    fontSize: 15,
    marginTop: 4,
  },

  row: { flexDirection: 'row', gap: 10, marginTop: 6, alignItems: 'center' },
  flex: { flex: 1 },
  primaryButton: {
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: COLORS.black, fontSize: 16, fontWeight: '800' },
  secondaryButton: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  secondaryButtonWide: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  secondaryButtonText: { color: COLORS.white, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginVertical: 6 },
  star: { fontSize: 38, color: COLORS.border },
  starActive: { color: COLORS.gold },
});
