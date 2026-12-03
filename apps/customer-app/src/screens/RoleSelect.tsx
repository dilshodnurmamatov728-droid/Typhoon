// Birinchi kirishda bir marta so'raladi: "Mijozmisiz yoki Haydovchimisiz?"
// Tanlov profiles.app_mode ga yoziladi — keyin qayta so'ralmaydi (menyudan almashtirish mumkin).
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../theme';
import { LAST_FRAME } from './Splash';

export type AppMode = 'customer' | 'driver';

type Props = { busy: boolean; onSelect: (mode: AppMode) => void; onLogout: () => void };

export default function RoleSelect({ busy, onSelect, onLogout }: Props) {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Image source={LAST_FRAME} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.shade} />
      <View style={styles.content}>
        <Text style={styles.brand}>TYPHOON</Text>
        <Text style={styles.question}>Siz kimsiz?</Text>

        <Pressable style={styles.option} onPress={() => onSelect('customer')} disabled={busy}>
          <Text style={styles.emoji}>🙋</Text>
          <View style={styles.flex}>
            <Text style={styles.optionTitle}>Mijozman</Text>
            <Text style={styles.optionText}>Taksi chaqirmoqchiman</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable style={styles.option} onPress={() => onSelect('driver')} disabled={busy}>
          <Text style={styles.emoji}>🚕</Text>
          <View style={styles.flex}>
            <Text style={styles.optionTitle}>Haydovchiman</Text>
            <Text style={styles.optionText}>Taksichi bo'lib buyurtma olmoqchiman</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        {busy ? (
          <ActivityIndicator color={COLORS.gold} style={{ marginTop: 8 }} />
        ) : (
          <Text style={styles.hint}>Keyin menyudan boshqa rejimga o'tishingiz mumkin.</Text>
        )}
        <Pressable onPress={onLogout} hitSlop={8} style={{ alignSelf: 'center', marginTop: 6 }}>
          <Text style={styles.logout}>Boshqa raqam bilan kirish</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black, justifyContent: 'flex-end' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  content: { padding: 20, paddingBottom: 40, gap: 12 },
  brand: { color: COLORS.gold, fontSize: 22, fontWeight: '900', letterSpacing: 6, textAlign: 'center' },
  question: { color: COLORS.white, fontSize: 26, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(21,21,23,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.5)',
    borderRadius: 18,
    padding: 18,
  },
  emoji: { fontSize: 32 },
  flex: { flex: 1 },
  optionTitle: { color: COLORS.gold, fontSize: 20, fontWeight: '800' },
  optionText: { color: COLORS.white, opacity: 0.85, fontSize: 14, marginTop: 2 },
  arrow: { color: COLORS.gold, fontSize: 30, fontWeight: '300' },
  hint: { color: COLORS.gray, fontSize: 13, textAlign: 'center', marginTop: 4 },
  logout: { color: COLORS.gray, fontSize: 13, textDecorationLine: 'underline' },
});
