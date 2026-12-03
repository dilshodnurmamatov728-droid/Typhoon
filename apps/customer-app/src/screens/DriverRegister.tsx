// Haydovchi bo'lib ro'yxatdan o'tish va admin tasdiqlashini kutish.
//  - status = null      -> anketa (ism, mashina, rang, davlat raqami) -> register_driver()
//  - status = 'pending' -> "Tasdiqlash kutilmoqda" (ma'lumotni tahrirlash mumkin)
//  - status = 'blocked' -> "Akkaunt bloklangan"
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme';
import CarView from '../components/CarView';
import { COLORS as CAR_COLORS } from '../components/carShapes';

export type DriverStatus = 'pending' | 'approved' | 'blocked';

const MODELS = ['Cobalt', 'Nexia 3', 'Gentra', 'Lacetti', 'Spark', 'Matiz', 'Malibu', 'Onix', 'Tracker', 'Damas'];
const COLOR_NAMES: Record<string, string> = {
  oq: 'Oq',
  qora: 'Qora',
  kumush: 'Kumush',
  kulrang: 'Kulrang',
  kok: "Ko'k",
  toq_kok: "To'q ko'k",
  havorang: 'Havorang',
  qizil: 'Qizil',
  toq_qizil: "To'q qizil",
  yashil: 'Yashil',
  sariq: 'Sariq',
  jigarrang: 'Jigarrang',
  bej: 'Bej',
};

type Props = {
  status: DriverStatus | null;
  initial: { full_name: string | null; car_model: string | null; car_color: string | null; plate_number: string | null };
  onRegistered: (status: DriverStatus) => void;
  onRefresh: () => Promise<void>;
  onSwitchToCustomer: () => void;
  onLogout: () => void;
};

export default function DriverRegister({ status, initial, onRegistered, onRefresh, onSwitchToCustomer, onLogout }: Props) {
  const [editing, setEditing] = useState(status === null);
  const [name, setName] = useState(initial.full_name ?? '');
  const [model, setModel] = useState(initial.car_model ?? '');
  const [color, setColor] = useState(initial.car_color ?? '');
  const [plate, setPlate] = useState(initial.plate_number ?? '');
  const [busy, setBusy] = useState(false);

  const canSubmit = name.trim().length >= 2 && model.trim().length >= 2 && plate.trim().length >= 5;

  async function submit() {
    if (!canSubmit || busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('register_driver', {
      p_full_name: name.trim(),
      p_car_model: model.trim(),
      p_car_color: color.trim(),
      p_plate: plate.trim(),
    });
    setBusy(false);
    if (error) {
      Alert.alert('Saqlanmadi', error.message);
      return;
    }
    setEditing(false);
    onRegistered((data as DriverStatus) ?? 'pending');
  }

  async function refresh() {
    setBusy(true);
    await onRefresh();
    setBusy(false);
  }

  const footer = (
    <View style={styles.footer}>
      <Pressable onPress={onSwitchToCustomer} hitSlop={8}>
        <Text style={styles.link}>‹ Mijoz rejimiga o'tish</Text>
      </Pressable>
      <Pressable onPress={onLogout} hitSlop={8}>
        <Text style={styles.linkGray}>Chiqish</Text>
      </Pressable>
    </View>
  );

  if (status === 'blocked') {
    return (
      <View style={[styles.container, styles.center]}>
        <StatusBar style="light" />
        <Text style={styles.brand}>TYPHOON · HAYDOVCHI</Text>
        <Text style={styles.title}>Akkaunt bloklangan</Text>
        <Text style={styles.subtitle}>Batafsil ma'lumot uchun Typhoon ma'muriyatiga murojaat qiling.</Text>
        {footer}
      </View>
    );
  }

  if (!editing && status === 'pending') {
    return (
      <View style={[styles.container, styles.center]}>
        <StatusBar style="light" />
        <Text style={styles.brand}>TYPHOON · HAYDOVCHI</Text>
        <Text style={styles.big}>⏳</Text>
        <Text style={styles.title}>Arizangiz ko'rib chiqilmoqda</Text>
        <Text style={styles.subtitle}>
          Admin ma'lumotlaringizni tekshirib tasdiqlagach, shu yerda "Online" tugmasi chiqadi va buyurtma olasiz.
        </Text>
        <View style={styles.summary}>
          <CarView model={model} color={color} width={220} />
          <Text style={styles.summaryText}>{name}</Text>
          <Text style={styles.summaryText}>
            {model}
            {color ? ` · ${color}` : ''}
          </Text>
          <View style={styles.plate}>
            <Text style={styles.plateText}>{plate.toUpperCase()}</Text>
          </View>
        </View>
        <Pressable style={styles.button} onPress={refresh} disabled={busy}>
          {busy ? <ActivityIndicator color={COLORS.black} /> : <Text style={styles.buttonText}>Holatni tekshirish</Text>}
        </Pressable>
        <Pressable style={styles.buttonOutline} onPress={() => setEditing(true)}>
          <Text style={styles.buttonOutlineText}>Ma'lumotni tahrirlash</Text>
        </Pressable>
        {footer}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>TYPHOON · HAYDOVCHI</Text>
        <Text style={styles.title}>Haydovchi bo'lib ro'yxatdan o'tish</Text>
        <Text style={styles.subtitle}>Mijoz sizni va mashinangizni shu ma'lumot orqali taniydi.</Text>

        <Text style={styles.label}>ISM FAMILIYA</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Masalan: Alisher Karimov"
          placeholderTextColor={COLORS.gray}
          maxLength={60}
        />

        <Text style={styles.label}>MASHINA MODELI</Text>
        <View style={styles.chips}>
          {MODELS.map((m) => (
            <Pressable key={m} style={[styles.chip, model === m && styles.chipActive]} onPress={() => setModel(m)}>
              <Text style={[styles.chipText, model === m && styles.chipTextActive]}>{m}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          style={styles.input}
          value={model}
          onChangeText={setModel}
          placeholder="Ro'yxatda yo'q bo'lsa — yozing"
          placeholderTextColor={COLORS.gray}
          maxLength={40}
        />

        <Text style={styles.label}>RANGI</Text>
        <View style={styles.chips}>
          {CAR_COLORS.map((c) => {
            const title = COLOR_NAMES[c.key] ?? c.key;
            const active = color === title;
            return (
              <Pressable key={c.key} style={[styles.chip, active && styles.chipActive]} onPress={() => setColor(title)}>
                <View style={[styles.swatch, { backgroundColor: c.hex }]} />
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{title}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.preview}>
          <CarView model={model || null} color={color || null} width={240} />
        </View>

        <Text style={styles.label}>DAVLAT RAQAMI</Text>
        <TextInput
          style={[styles.input, styles.plateInput]}
          value={plate}
          onChangeText={(t) => setPlate(t.toUpperCase())}
          placeholder="80 A 123 BC"
          placeholderTextColor={COLORS.gray}
          autoCapitalize="characters"
          maxLength={14}
        />

        <Pressable style={[styles.button, (!canSubmit || busy) && styles.disabled]} onPress={submit} disabled={!canSubmit || busy}>
          {busy ? <ActivityIndicator color={COLORS.black} /> : <Text style={styles.buttonText}>Arizani yuborish</Text>}
        </Pressable>
        {status === 'pending' && (
          <Pressable style={styles.buttonOutline} onPress={() => setEditing(false)}>
            <Text style={styles.buttonOutlineText}>Bekor qilish</Text>
          </Pressable>
        )}
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  center: { justifyContent: 'center', padding: 24, gap: 12 },
  form: { padding: 20, paddingTop: 56, paddingBottom: 40, gap: 10 },
  brand: { color: COLORS.gold, fontSize: 16, fontWeight: '900', letterSpacing: 4, textAlign: 'center', marginBottom: 8 },
  big: { fontSize: 48, textAlign: 'center' },
  title: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  subtitle: { color: COLORS.gray, fontSize: 14, lineHeight: 20 },
  label: { color: COLORS.gold, fontSize: 12, fontWeight: '800', letterSpacing: 1.5, marginTop: 10 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    color: COLORS.white,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  plateInput: { fontSize: 20, fontWeight: '800', letterSpacing: 2, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { borderColor: COLORS.gold, backgroundColor: 'rgba(212,175,55,0.15)' },
  chipText: { color: COLORS.white, fontSize: 14 },
  chipTextActive: { color: COLORS.gold, fontWeight: '700' },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: '#555' },
  preview: { alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 10, marginTop: 8 },
  summary: { alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 16, padding: 14, gap: 4 },
  summaryText: { color: COLORS.white, fontSize: 15 },
  plate: { marginTop: 6, backgroundColor: COLORS.white, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 },
  plateText: { color: COLORS.black, fontWeight: '900', letterSpacing: 2, fontSize: 16 },
  button: { backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  buttonText: { color: COLORS.black, fontSize: 17, fontWeight: '800' },
  buttonOutline: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  buttonOutlineText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.45 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  link: { color: COLORS.gold, fontSize: 14, fontWeight: '600' },
  linkGray: { color: COLORS.gray, fontSize: 14 },
});
