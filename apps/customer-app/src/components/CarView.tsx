// Haydovchi mashinasini ko'rsatadi:
//  1) Haydovchining o'z mashinasi rasmi (Supabase Storage, photoUrl) — eng aniq.
//  2) Model/rang bo'yicha tayyor rasm (assets/cars/<model>_<rang>.png) bo'lsa — shuni.
//  3) Yo'q bo'lsa yoki rasm yuklanmasa — chizma: kuzov turi modelga, rangi mashina rangiga qarab.
import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import CAR_IMAGES from '../../assets/cars';
import { SHAPES, bodyTypeOf, colorHexOf, colorKeyOf, modelKeyOf, shade } from './carShapes';

type Props = { model: string | null; color: string | null; width?: number; photoUrl?: string | null };

export default function CarView({ model, color, width = 260, photoUrl }: Props) {
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => setPhotoFailed(false), [photoUrl]);

  if (photoUrl && !photoFailed) {
    // Telefon rasmi (odatda 4:3) — ramkaga to'ldirib, burchaklari yumaloq
    return (
      <Image
        source={{ uri: photoUrl }}
        style={{ width, height: (width * 3) / 4, borderRadius: 14 }}
        resizeMode="cover"
        onError={() => setPhotoFailed(true)}
      />
    );
  }

  const photo = CAR_IMAGES[`${modelKeyOf(model)}_${colorKeyOf(color)}`];
  if (photo) {
    // Render rasmlar 16:9 (1280x720), mashina shaffof fonda
    return <Image source={photo} style={{ width, height: (width * 9) / 16 }} resizeMode="contain" />;
  }
  return <DrawnCar model={model} color={color} width={width} />;
}

function DrawnCar({ model, color, width }: Required<Pick<Props, 'width'>> & Props) {
  const s = SHAPES[bodyTypeOf(model)];
  const base = colorHexOf(color);
  const dark = base === '#1A1A1A'; // qora mashinada yaltiroq kuchliroq ko'rinsin

  return (
    <Svg width={width} height={(width * 140) / 320} viewBox="0 0 320 140">
      <Defs>
        <LinearGradient id="paint" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(base, dark ? 0.35 : 0.3)} />
          <Stop offset="0.45" stopColor={base} />
          <Stop offset="1" stopColor={shade(base, -0.45)} />
        </LinearGradient>
        <LinearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.35 : 0.45} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5B6B7C" />
          <Stop offset="0.5" stopColor="#1E252D" />
          <Stop offset="1" stopColor="#0E1216" />
        </LinearGradient>
        <RadialGradient id="rim" cx="0.4" cy="0.35" r="0.7">
          <Stop offset="0" stopColor="#F4F5F7" />
          <Stop offset="0.6" stopColor="#A9AEB5" />
          <Stop offset="1" stopColor="#5E636A" />
        </RadialGradient>
        <RadialGradient id="shadow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#000000" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Yerdagi soya */}
      <Ellipse cx="160" cy="128" rx="150" ry="10" fill="url(#shadow)" />

      {/* Kuzov */}
      <Path d={s.body} fill="url(#paint)" stroke={shade(base, -0.55)} strokeWidth={1.2} />
      {/* Yuqori qismdagi yaltiroq */}
      <Path d={s.body} fill="url(#gloss)" opacity={0.6} />
      {/* Oynalar va ustun */}
      <Path d={s.windows} fill="url(#glass)" />
      <Rect x={s.pillarX - 3} y={s.doorTop - 26} width={6} height={26} fill={shade(base, -0.3)} />
      {/* Oyna ustidagi aks */}
      <Path d={s.windows} fill="#FFFFFF" opacity={0.08} />

      {/* Kuzov chizig'i, eshik va tutqich */}
      <Line x1={s.wheels[0] - 50} y1={s.beltY} x2={s.wheels[1] + 50} y2={s.beltY} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.5} />
      <Line x1={s.pillarX} y1={s.doorTop} x2={s.pillarX} y2={104} stroke="#000000" strokeOpacity={0.3} strokeWidth={1} />
      <Rect x={s.pillarX - 22} y={s.doorTop + 10} width={12} height={3} rx={1.5} fill={shade(base, -0.5)} />
      <Rect x={s.pillarX + 12} y={s.doorTop + 10} width={12} height={3} rx={1.5} fill={shade(base, -0.5)} />

      {/* Chiroqlar */}
      <Path d={s.headlight} fill="#FFF6D5" stroke="#C9B77A" strokeWidth={0.8} />
      <Path d={s.taillight} fill="#C0262D" />

      {/* G'ildiraklar */}
      {s.wheels.map((x) => (
        <G key={x}>
          <Circle cx={x} cy={106} r={s.wheelR} fill="#141414" />
          <Circle cx={x} cy={106} r={s.wheelR * 0.6} fill="url(#rim)" />
          <Circle cx={x} cy={106} r={s.wheelR * 0.18} fill="#3A3D42" />
        </G>
      ))}
    </Svg>
  );
}
