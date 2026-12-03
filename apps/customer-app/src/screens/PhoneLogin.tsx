// Telefon raqam + SMS kod bilan kirish (mijoz ham, haydovchi ham).
// 1) +998 dan keyin 9 ta raqam -> "Kod olish" (Supabase SMS yuboradi)
// 2) SMS'dagi 6 xonali kod -> "Tasdiqlash" -> tizimga kirildi
import { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../lib/supabase';
import { COLORS } from '../theme';
import { LAST_FRAME } from './Splash';

const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;

// "90 123 45 67" ko'rinishida chiqaradi
function formatLocal(digits: string): string {
  const d = digits.slice(0, 9);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
}

function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('expired') || m.includes('invalid') || m.includes('token')) return "Kod noto'g'ri yoki eskirgan. Qaytadan urinib ko'ring.";
  if (m.includes('rate') || m.includes('too many') || m.includes('seconds')) return "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.";
  if (m.includes('network') || m.includes('fetch')) return 'Internetga ulanib bo\'lmadi. Internetni tekshiring.';
  if (m.includes('provider') || m.includes('sms')) return "SMS yuborib bo'lmadi. Keyinroq urinib ko'ring.";
  return message;
}

export default function PhoneLogin() {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [digits, setDigits] = useState(''); // +998 dan keyingi 9 raqam
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<ComponentRef<typeof TextInput>>(null);

  const phone = `+998${digits}`;
  const phoneValid = digits.length === 9;

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  async function sendCode() {
    if (!phoneValid || busy) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.signInWithOtp({ phone });
    setBusy(false);
    if (e) {
      setError(friendlyError(e.message));
      return;
    }
    setCode('');
    setStep('code');
    setResendIn(RESEND_SECONDS);
    setTimeout(() => codeRef.current?.focus(), 300);
  }

  async function verify(value: string = code) {
    if (value.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.verifyOtp({ phone, token: value, type: 'sms' });
    setBusy(false);
    if (e) {
      setError(friendlyError(e.message));
      setCode('');
    }
    // Muvaffaqiyatli bo'lsa App.tsx sessiyani o'zi sezadi (onAuthStateChange) va keyingi ekranga o'tadi
  }

  function onCodeChange(text: string) {
    const v = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(v);
    if (v.length === CODE_LENGTH) verify(v);
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar style="light" />
      <Image source={LAST_FRAME} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.shade} />

      <View style={styles.card}>
        <Text style={styles.brand}>TYPHOON</Text>

        {step === 'phone' ? (
          <>
            <Text style={styles.title}>Telefon raqamingiz</Text>
            <Text style={styles.subtitle}>Raqamingizga SMS orqali kod yuboramiz</Text>
            <View style={styles.phoneRow}>
              <Text style={styles.prefix}>+998</Text>
              <TextInput
                style={styles.phoneInput}
                value={formatLocal(digits)}
                onChangeText={(t) => setDigits(t.replace(/\D/g, '').slice(0, 9))}
                keyboardType="number-pad"
                placeholder="90 123 45 67"
                placeholderTextColor={COLORS.gray}
                maxLength={12}
                autoFocus
                onSubmitEditing={sendCode}
              />
            </View>
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={[styles.button, (!phoneValid || busy) && styles.disabled]}
              onPress={sendCode}
              disabled={!phoneValid || busy}
            >
              {busy ? <ActivityIndicator color={COLORS.black} /> : <Text style={styles.buttonText}>Kod olish</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.title}>SMS kodni kiriting</Text>
            <Text style={styles.subtitle}>+998 {formatLocal(digits)} raqamiga {CODE_LENGTH} xonali kod yuborildi</Text>
            <TextInput
              ref={codeRef}
              style={styles.codeInput}
              value={code}
              onChangeText={onCodeChange}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={CODE_LENGTH}
              placeholder="••••••"
              placeholderTextColor={COLORS.gray}
            />
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={[styles.button, (code.length !== CODE_LENGTH || busy) && styles.disabled]}
              onPress={() => verify()}
              disabled={code.length !== CODE_LENGTH || busy}
            >
              {busy ? <ActivityIndicator color={COLORS.black} /> : <Text style={styles.buttonText}>Tasdiqlash</Text>}
            </Pressable>
            <View style={styles.linksRow}>
              <Pressable onPress={() => { setStep('phone'); setError(null); }} hitSlop={8}>
                <Text style={styles.link}>‹ Raqamni o'zgartirish</Text>
              </Pressable>
              <Pressable onPress={sendCode} disabled={resendIn > 0 || busy} hitSlop={8}>
                <Text style={[styles.link, resendIn > 0 && { color: COLORS.gray }]}>
                  {resendIn > 0 ? `Qayta yuborish (${resendIn})` : 'Kodni qayta yuborish'}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black, justifyContent: 'flex-end' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)' },
  card: {
    margin: 16,
    marginBottom: 32,
    padding: 22,
    borderRadius: 22,
    backgroundColor: 'rgba(11,11,12,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    gap: 12,
  },
  brand: { color: COLORS.gold, fontSize: 22, fontWeight: '900', letterSpacing: 6, textAlign: 'center' },
  title: { color: COLORS.white, fontSize: 20, fontWeight: '800', marginTop: 4 },
  subtitle: { color: COLORS.gray, fontSize: 14 },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
  },
  prefix: { color: COLORS.gold, fontSize: 20, fontWeight: '800', marginRight: 10 },
  phoneInput: { flex: 1, color: COLORS.white, fontSize: 20, fontWeight: '700', paddingVertical: 14, letterSpacing: 1 },
  codeInput: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 12,
    textAlign: 'center',
    paddingVertical: 12,
  },
  error: { color: COLORS.red, fontSize: 14 },
  button: { backgroundColor: COLORS.gold, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  buttonText: { color: COLORS.black, fontSize: 17, fontWeight: '800' },
  disabled: { opacity: 0.45 },
  linksRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  link: { color: COLORS.gold, fontSize: 14, fontWeight: '600' },
});
