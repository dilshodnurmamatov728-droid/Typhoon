// Mashina shakllari, model va rang nomlari.
// CarView.tsx avval foto-realistik rasmni qidiradi (assets/cars), topilmasa shu shakllardan chizadi.
// Shakllar umumiy (sedan / hatchback / miniven) — aniq brend dizayni emas.

export type BodyType = 'sedan' | 'hatchback' | 'minivan';

type Shape = {
  body: string;        // kuzov konturi
  windows: string;     // oynalar
  pillarX: number;     // old va orqa oyna orasidagi ustun
  doorTop: number;     // eshik chizig'i qayerdan boshlanadi (y)
  beltY: number;       // kuzov bo'ylab yorug' chiziq (y)
  wheels: [number, number];
  wheelR: number;
  headlight: string;
  taillight: string;
};

// viewBox: 0 0 320 140, yer y=128, mashina o'ngga qaragan
export const SHAPES: Record<BodyType, Shape> = {
  sedan: {
    body:
      'M18,102 L18,84 Q20,74 40,71 L92,66 Q110,39 128,34 L190,33 Q210,35 236,63 L286,70 Q302,74 304,86 L304,102 Q304,106 298,106 L266,106 A26,26 0 0 0 214,106 L106,106 A26,26 0 0 0 54,106 L24,106 Q18,106 18,102 Z',
    windows: 'M100,66 Q115,42 131,38 L188,37 Q206,39 226,64 Z',
    pillarX: 163,
    doorTop: 66,
    beltY: 82,
    wheels: [80, 240],
    wheelR: 22,
    headlight: 'M288,74 Q300,76 302,84 L290,82 Z',
    taillight: 'M19,80 Q22,74 30,73 L30,82 L19,83 Z',
  },
  hatchback: {
    body:
      'M30,102 L30,80 Q30,56 52,46 L100,40 L180,39 Q200,41 226,64 L280,70 Q296,74 298,86 L298,102 Q298,106 292,106 L262,106 A26,26 0 0 0 210,106 L112,106 A26,26 0 0 0 60,106 L36,106 Q30,106 30,102 Z',
    windows: 'M46,64 Q49,51 62,48 L180,43 Q196,45 218,64 Z',
    pillarX: 140,
    doorTop: 64,
    beltY: 82,
    wheels: [86, 236],
    wheelR: 22,
    headlight: 'M282,74 Q294,76 296,84 L284,82 Z',
    taillight: 'M31,66 L38,64 L38,80 L31,81 Z',
  },
  minivan: {
    body:
      'M34,102 L34,46 Q34,32 50,30 L230,30 Q248,30 262,52 L282,72 Q292,76 292,88 L292,102 Q292,106 286,106 L262,106 A24,24 0 0 0 214,106 L110,106 A24,24 0 0 0 62,106 L40,106 Q34,106 34,102 Z',
    windows: 'M44,40 L226,40 Q238,40 250,58 L44,60 Z',
    pillarX: 196,
    doorTop: 58,
    beltY: 80,
    wheels: [86, 238],
    wheelR: 20,
    headlight: 'M280,76 Q290,79 291,88 L280,86 Z',
    taillight: 'M35,62 L41,62 L41,80 L35,80 Z',
  },
};

// ---------------------------------------------------------------------
// Modellar: kalit (rasm fayli nomi) va kuzov turi.
// Yangi model qo'shsangiz: shu ro'yxatga ham qo'shing.
// ---------------------------------------------------------------------
const MODELS: { key: string; match: RegExp; body: BodyType }[] = [
  { key: 'nexia3', match: /nexia/, body: 'sedan' },
  { key: 'cobalt', match: /cobalt/, body: 'sedan' },
  { key: 'gentra', match: /gentra/, body: 'sedan' },
  { key: 'lacetti', match: /lacetti/, body: 'sedan' },
  { key: 'malibu', match: /malibu/, body: 'sedan' },
  { key: 'onix', match: /onix/, body: 'sedan' },
  { key: 'spark', match: /spark/, body: 'hatchback' },
  { key: 'matiz', match: /matiz/, body: 'hatchback' },
  { key: 'tracker', match: /tracker/, body: 'hatchback' },
  { key: 'damas', match: /damas|labo/, body: 'minivan' },
];

export function modelKeyOf(model: string | null | undefined): string | null {
  const m = (model ?? '').toLowerCase();
  return MODELS.find((x) => x.match.test(m))?.key ?? null;
}

export function bodyTypeOf(model: string | null | undefined): BodyType {
  const m = (model ?? '').toLowerCase();
  const known = MODELS.find((x) => x.match.test(m));
  if (known) return known.body;
  if (/van|miniven/.test(m)) return 'minivan';
  if (/hatch/.test(m)) return 'hatchback';
  return 'sedan';
}

// ---------------------------------------------------------------------
// Ranglar: kalit (rasm fayli nomi), HEX va tanish nomlar (o'zbekcha / ruscha / inglizcha).
// Uzunroq nomlar avval tekshiriladi ("to'q ko'k" "ko'k" dan oldin).
// tools/render_cars.py dagi COLORS bilan bir xil bo'lishi kerak.
// ---------------------------------------------------------------------
export const COLORS: { key: string; hex: string; match: RegExp }[] = [
  { key: 'toq_kok', hex: '#1F2F5C', match: /to.?q ?ko.?k|dark ?blue|тёмно-син|темно-син/ },
  { key: 'toq_qizil', hex: '#6E1423', match: /to.?q ?qizil|olcha|bordo|бордо|вишн/ },
  { key: 'havorang', hex: '#7FB3E0', match: /havorang|osmon|голуб|light ?blue/ },
  { key: 'kumush', hex: '#B8BCC2', match: /kumush|silver|серебр/ },
  { key: 'kulrang', hex: '#7D8288', match: /kulrang|grey|gray|сер/ },
  { key: 'oq', hex: '#F2F2F2', match: /oq|white|бел/ },
  { key: 'qora', hex: '#1A1A1A', match: /qora|black|чёрн|черн/ },
  { key: 'kok', hex: '#2F5DA8', match: /ko.?k|moviy|blue|син/ },
  { key: 'qizil', hex: '#B3202A', match: /qizil|red|красн/ },
  { key: 'yashil', hex: '#2E7D4F', match: /yashil|green|зел/ },
  { key: 'sariq', hex: '#E8C547', match: /sariq|yellow|жёлт|желт/ },
  { key: 'jigarrang', hex: '#6B4A2F', match: /jigarrang|qo.?ng.?ir|brown|коричн/ },
  { key: 'bej', hex: '#D8C3A0', match: /bej|beige|беж/ },
];

export function colorKeyOf(color: string | null | undefined): string | null {
  const c = (color ?? '').toLowerCase().trim();
  return COLORS.find((x) => x.match.test(c))?.key ?? null;
}

export function colorHexOf(color: string | null | undefined): string {
  const c = (color ?? '').toLowerCase().trim();
  if (/^#[0-9a-f]{6}$/.test(c)) return c; // admin to'g'ridan-to'g'ri HEX yozgan bo'lsa
  return COLORS.find((x) => x.match.test(c))?.hex ?? '#9A9A9F'; // noma'lum — kulrang
}

// Rangni ochroq (+) yoki to'qroq (-) qiladi. amount: -1..1
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))
  );
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}
