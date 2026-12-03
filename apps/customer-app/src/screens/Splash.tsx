// Kirish ekrani + tornado animatsiyasi.
//  - Hali kirmagan odam: qora fon, tilla tornado, "TYPHOON" va "Kirish" tugmasi.
//    "Kirish" bosilganda tornado tepadan va pastdan ulanib, chaqmoq bilan paydo bo'ladi (video).
//  - Avval kirgan odam: ilova ochilganda animatsiya o'zi o'ynaydi.
//  Ekranga bossa — animatsiya o'tkazib yuboriladi.
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { COLORS } from '../theme';

const VIDEO = require('../../assets/splash/tornado_splash.mp4');
export const LAST_FRAME = require('../../assets/splash/tornado_last_frame.jpg');
const MAX_VIDEO_MS = 6000; // video biror sabab bilan tugamasa ham shuncha vaqtda o'tib ketadi

type Props = {
  autoPlay: boolean; // true — "Kirish" tugmasisiz, darhol animatsiya
  onDone: () => void;
};

export default function Splash({ autoPlay, onDone }: Props) {
  const [playing, setPlaying] = useState(autoPlay);
  const finished = useRef(false);
  const fade = useRef(new Animated.Value(autoPlay ? 1 : 0)).current;

  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = false;
    p.muted = true;
  });

  function finish() {
    if (finished.current) return;
    finished.current = true;
    try {
      player.pause();
    } catch {
      // player allaqachon yopilgan bo'lishi mumkin
    }
    onDone();
  }

  useEffect(() => {
    const sub = player.addListener('playToEnd', finish);
    const err = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') finish();
    });
    return () => {
      sub.remove();
      err.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);

  useEffect(() => {
    if (!playing) return;
    Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    player.currentTime = 0;
    player.play();
    const t = setTimeout(finish, MAX_VIDEO_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  if (!playing) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <Image source={LAST_FRAME} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={styles.shade} />
        <View style={styles.bottom}>
          <Text style={styles.brand}>TYPHOON</Text>
          <Text style={styles.tagline}>Qorako'l taksi · eng yaqin haydovchi</Text>
          <Pressable style={styles.button} onPress={() => setPlaying(true)}>
            <Text style={styles.buttonText}>Kirish</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable style={styles.container} onPress={finish}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
        />
      </Animated.View>
      <Text style={styles.skip}>O'tkazish ›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.black },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.1)' },
  bottom: { position: 'absolute', left: 24, right: 24, bottom: 56, alignItems: 'center' },
  brand: { color: COLORS.gold, fontSize: 40, fontWeight: '900', letterSpacing: 10 },
  tagline: { color: COLORS.white, opacity: 0.8, fontSize: 14, marginTop: 6, marginBottom: 28 },
  button: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.gold,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
  },
  buttonText: { color: COLORS.black, fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  skip: { position: 'absolute', right: 20, bottom: 40, color: COLORS.white, opacity: 0.6, fontSize: 13 },
});
