// Typhoon — yagona ilova: ichida Mijoz va Haydovchi bo'limlari.
//
// Ekranlar ketma-ketligi:
//   1) Splash: tilla tornado. Kirmagan odam "Kirish" bosadi -> tornado paydo bo'lish animatsiyasi.
//   2) Telefon raqam + SMS kod (PhoneLogin)
//   3) Birinchi marta: "Mijozmisiz yoki Haydovchimisiz?" (RoleSelect) — keyin qayta so'ralmaydi
//   4) Mijoz -> CustomerHome (taksi chaqirish)
//      Haydovchi -> tasdiqlanmagan bo'lsa anketa/kutish (DriverRegister), tasdiqlangan bo'lsa DriverHome
//   Menyudan istalgan payt boshqa rejimga o'tish yoki akkauntdan chiqish mumkin.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigError } from './src/lib/supabase';
import './src/lib/push'; // bildirishnoma sozlamasi (ilova ochiq bo'lganda ham ko'rinsin)
import { COLORS } from './src/theme';
import ErrorBoundary from './src/components/ErrorBoundary';
import Splash from './src/screens/Splash';
import PhoneLogin from './src/screens/PhoneLogin';
import RoleSelect, { AppMode } from './src/screens/RoleSelect';
import CustomerHome from './src/screens/CustomerHome';
import DriverHome from './src/screens/DriverHome';
import DriverRegister, { DriverStatus } from './src/screens/DriverRegister';

const MODE_KEY = 'typhoon.mode';

type DriverRow = {
  status: DriverStatus;
  car_model: string | null;
  car_color: string | null;
  plate_number: string | null;
};
type Account = {
  mode: AppMode | null;
  full_name: string | null;
  driver: DriverRow | null;
};

export default function App() {
  if (supabaseConfigError) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.black, justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: COLORS.gold, fontSize: 18, fontWeight: '800', marginBottom: 12 }}>Sozlama xatosi</Text>
        <Text style={{ color: COLORS.white, fontSize: 15 }}>{supabaseConfigError}</Text>
      </View>
    );
  }
  return (
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  );
}

function Root() {
  const [session, setSession] = useState<Session | null | undefined>(undefined); // undefined = hali bilinmaydi
  const [splashDone, setSplashDone] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const uid = session?.user.id ?? null;

  // Sessiya: telefonda saqlangan bo'lsa qayta SMS so'ralmaydi
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Kirgandan keyin: rejim (mijoz/haydovchi) va haydovchi holatini yuklaymiz
  useEffect(() => {
    if (!uid) {
      setAccount(null);
      return;
    }
    loadAccount(uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  async function loadAccount(id: string) {
    setLoadError(null);
    const [{ data: p, error: pe }, { data: d, error: de }, cached] = await Promise.all([
      supabase.from('profiles').select('full_name, app_mode').eq('id', id).maybeSingle(),
      supabase.from('drivers').select('status, car_model, car_color, plate_number').eq('id', id).maybeSingle(),
      AsyncStorage.getItem(MODE_KEY).catch(() => null),
    ]);
    if (pe || de) {
      setLoadError((pe ?? de)?.message ?? 'Internetni tekshiring.');
      return;
    }
    const saved = (p as any)?.app_mode ?? cached;
    const mode: AppMode | null = saved === 'customer' || saved === 'driver' ? saved : null;
    setAccount({ mode, full_name: (p as any)?.full_name ?? null, driver: (d as DriverRow | null) ?? null });
  }

  async function reloadDriver() {
    if (!uid) return;
    const { data } = await supabase
      .from('drivers')
      .select('status, car_model, car_color, plate_number')
      .eq('id', uid)
      .maybeSingle();
    setAccount((a) => (a ? { ...a, driver: (data as DriverRow | null) ?? null } : a));
  }

  async function setMode(mode: AppMode) {
    if (!uid) return;
    setBusy(true);
    await AsyncStorage.setItem(MODE_KEY, mode).catch(() => {});
    const { error } = await supabase.from('profiles').update({ app_mode: mode }).eq('id', uid);
    if (error) console.warn('Rejim serverga yozilmadi', error.message); // telefonda saqlangani yetarli
    if (mode === 'driver') await reloadDriver();
    setAccount((a) => (a ? { ...a, mode } : a));
    setBusy(false);
  }

  async function logout() {
    await AsyncStorage.removeItem(MODE_KEY).catch(() => {});
    await supabase.auth.signOut();
    setAccount(null);
  }

  // --- Ekranni tanlash ---
  if (session === undefined) return <Blank />;

  if (!splashDone) {
    // Avval kirgan odamga "Kirish" tugmasisiz, animatsiya o'zi o'ynaydi
    return <Splash autoPlay={!!session} onDone={() => setSplashDone(true)} />;
  }

  if (!session || !uid) return <PhoneLogin />;

  if (loadError) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.black, justifyContent: 'center', padding: 24, gap: 14 }}>
        <Text style={{ color: COLORS.gold, fontSize: 18, fontWeight: '800' }}>Serverga ulanib bo'lmadi</Text>
        <Text style={{ color: COLORS.white, fontSize: 14 }}>{loadError}</Text>
        <Pressable
          onPress={() => loadAccount(uid)}
          style={{ backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}
        >
          <Text style={{ color: COLORS.black, fontWeight: '800', fontSize: 16 }}>Qayta urinish</Text>
        </Pressable>
      </View>
    );
  }

  if (!account) return <Blank />;

  if (!account.mode) {
    return <RoleSelect busy={busy} onSelect={setMode} onLogout={logout} />;
  }

  if (account.mode === 'customer') {
    return <CustomerHome key={uid} userId={uid} onSwitchToDriver={() => setMode('driver')} onLogout={logout} />;
  }

  // Haydovchi rejimi
  if (account.driver?.status === 'approved') {
    return <DriverHome key={uid} userId={uid} onSwitchToCustomer={() => setMode('customer')} onLogout={logout} />;
  }
  return (
    <DriverRegister
      status={account.driver?.status ?? null}
      initial={{
        full_name: account.full_name,
        car_model: account.driver?.car_model ?? null,
        car_color: account.driver?.car_color ?? null,
        plate_number: account.driver?.plate_number ?? null,
      }}
      onRegistered={() => reloadDriver()}
      onRefresh={reloadDriver}
      onSwitchToCustomer={() => setMode('customer')}
      onLogout={logout}
    />
  );
}

function Blank() {
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.black, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color={COLORS.gold} size="large" />
    </View>
  );
}
