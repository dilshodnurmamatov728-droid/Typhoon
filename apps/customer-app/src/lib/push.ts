// Push bildirishnomalar (Expo push). Bitta ilovada ikki kanal:
//   'ride'   — mijoz uchun: "Haydovchi yo'lda", "Haydovchi yetib keldi"...
//   'offers' — haydovchi uchun: "Yangi buyurtma"
// Token mijoz rejimida profiles.push_token ga, haydovchi rejimida drivers.push_token ga yoziladi.
import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { supabase } from './supabase';

// Ilova ochiq bo'lganda ham bildirishnoma ovoz bilan ko'rinsin
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('ride', {
    name: 'Safar holati',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 300, 150, 300],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync('offers', {
    name: 'Yangi buyurtmalar (haydovchi)',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    vibrationPattern: [0, 400, 200, 400],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

// Ruxsat so'raydi va Expo push tokenni qaytaradi (bo'lmasa null)
async function getToken(insist: boolean): Promise<string | null> {
  if (!Device.isDevice) return null;
  await ensureChannels();
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && (current.canAskAgain || insist)) {
    granted = (await Notifications.requestPermissionsAsync()).granted;
  }
  if (!granted) {
    if (insist) {
      Alert.alert('Bildirishnomaga ruxsat bering', "Aks holda ilova yopiq bo'lganda buyurtmalarni ko'rmaysiz.");
    }
    return null;
  }
  const projectId =
    (Constants.expoConfig as any)?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

export async function registerCustomerPush(uid: string) {
  try {
    const token = await getToken(false);
    if (token) await supabase.from('profiles').update({ push_token: token }).eq('id', uid);
  } catch (e) {
    console.warn("Push ro'yxatdan o'tmadi", e);
  }
}

export async function registerDriverPush(uid: string) {
  try {
    const token = await getToken(true);
    if (token) await supabase.from('drivers').update({ push_token: token }).eq('id', uid);
  } catch (e) {
    console.warn("Push ro'yxatdan o'tmadi", e);
  }
}
