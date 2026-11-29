"""
Typhoon — mashina rasmlarini 3D modeldan avtomatik tayyorlash (Blender skripti).

Nima qiladi:
  tools/car_models/ ichidagi har bir 3D model (masalan cobalt.glb) uchun
  13 ta rangda foto-realistik rasm chiqaradi (shaffof fon, yerda soya, 3/4 burchak):
      apps/customer-app/assets/cars/cobalt_oq.webp, cobalt_qora.webp, ...
  va ilova uchun apps/customer-app/assets/cars/index.ts ro'yxatini qayta yozadi.

Ishga tushirish (PowerShell, Typhoon papkasida):
  & "C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe" -b -P tools\\render_cars.py
  (Blender versiyangiz boshqa bo'lsa, papka nomini moslang.)

  Faqat bitta modelni va bitta rangni sinab ko'rish (tez):
  & "...\\blender.exe" -b -P tools\\render_cars.py -- --only cobalt --colors oq

Model fayllari:
  tools/car_models/<kalit>.glb  (yoki .gltf / .fbx / .obj)
  Kalitlar: cobalt, nexia3, gentra, lacetti, malibu, onix, spark, matiz, tracker, damas
  (src/components/carShapes.ts dagi MODELS bilan bir xil)

Agar rasm noto'g'ri chiqsa — tools/car_models/<kalit>.json yarating:
  {"flip": true}                      mashina orqasi bilan turgan bo'lsa (180° buradi)
  {"paint": ["Body_Paint", "Door"]}   kuzov bo'yog'i materiallari nomi (avtomatik topilmasa)
  {"rotate": 90}                      mashina yonboshlab turgan bo'lsa (gradus)
"""

import bpy
import math
import os
import re
import sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODELS_DIR = os.path.join(HERE, "car_models")
OUT_DIR = os.path.join(ROOT, "apps", "customer-app", "assets", "cars")

# carShapes.ts dagi COLORS bilan bir xil (kalit, HEX)
COLORS = [
    ("oq", "#F2F2F2"), ("qora", "#1A1A1A"), ("kumush", "#B8BCC2"), ("kulrang", "#7D8288"),
    ("kok", "#2F5DA8"), ("toq_kok", "#1F2F5C"), ("havorang", "#7FB3E0"), ("qizil", "#B3202A"),
    ("toq_qizil", "#6E1423"), ("yashil", "#2E7D4F"), ("sariq", "#E8C547"),
    ("jigarrang", "#6B4A2F"), ("bej", "#D8C3A0"),
]

WIDTH, HEIGHT = 800, 450   # 16:9, ilovada 260 px kenglikda ko'rinadi — yetarli
SAMPLES = 96               # sifat; ko'proq = sekinroq

PAINT_HINT = re.compile(r"paint|body|kuzov|carpaint|car_paint|exterior|lak|кузов|краск", re.I)
NOT_PAINT = re.compile(
    r"glass|window|wind|tire|tyre|rubber|chrome|light|lamp|interior|seat|plastic|rim|wheel|"
    r"disk|disc|brake|mirror_glass|plate|logo|badge|grill|black|trim|steer|dash|engine", re.I)


# ---------------------------------------------------------------- yordamchilar
def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    only, colors = None, None
    for i, x in enumerate(a):
        if x == "--only":
            only = set(a[i + 1].split(","))
        if x == "--colors":
            colors = set(a[i + 1].split(","))
    return only, colors


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear(h):
    h = h.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def read_json(path):
    if not os.path.exists(path):
        return {}
    import json
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def import_model(path):
    ext = os.path.splitext(path)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == ".obj":
        try:
            bpy.ops.wm.obj_import(filepath=path)      # Blender 4.x
        except AttributeError:
            bpy.ops.import_scene.obj(filepath=path)   # Blender 3.x
    else:
        raise RuntimeError(f"Format qo'llanmaydi: {ext}")


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def world_bbox(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def normalize(cfg):
    """Mashinani markazga qo'yadi, uzunligi X o'qi bo'ylab, oldi +X tomonga, g'ildiraklar z=0 da."""
    objs = meshes()
    root = bpy.data.objects.new("CarRoot", None)
    bpy.context.scene.collection.objects.link(root)
    for o in bpy.context.scene.objects:
        if o.parent is None and o is not root:
            o.parent = root
    bpy.context.view_layer.update()

    lo, hi = world_bbox(objs)
    size = hi - lo
    rot = math.radians(cfg.get("rotate", 0))
    if size.y > size.x and "rotate" not in cfg:
        rot = math.radians(90)        # uzun tomoni Y bo'ylab — X ga buramiz
    if cfg.get("flip"):
        rot += math.pi
    root.rotation_euler[2] = rot
    bpy.context.view_layer.update()

    lo, hi = world_bbox(objs)
    length = max(hi.x - lo.x, 0.001)
    scale = 4.5 / length               # hamma mashina ~4.5 m uzunlikka keltiriladi
    root.scale = (scale, scale, scale)
    bpy.context.view_layer.update()
    lo, hi = world_bbox(objs)
    center = (lo + hi) / 2
    root.location = Vector((-center.x, -center.y, -lo.z))
    bpy.context.view_layer.update()
    return world_bbox(objs)


def find_paint_materials(cfg):
    names = cfg.get("paint")
    mats = {m for o in meshes() for m in o.data.materials if m}
    if names:
        return [m for m in mats if m.name in names]

    hinted = [m for m in mats if PAINT_HINT.search(m.name) and not NOT_PAINT.search(m.name)]
    if hinted:
        return hinted

    # Nomi bo'yicha topilmasa: eng katta yuzani egallagan material — odatda kuzov
    area = {}
    for o in meshes():
        sx, sy, sz = o.matrix_world.to_scale()
        k = abs(sx * sy * sz) ** (2 / 3)
        for p in o.data.polygons:
            if p.material_index < len(o.data.materials):
                m = o.data.materials[p.material_index]
                if m and not NOT_PAINT.search(m.name):
                    area[m] = area.get(m, 0) + p.area * k
    return [max(area, key=area.get)] if area else []


def principled(mat):
    if not mat.use_nodes:
        mat.use_nodes = True
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    return None


def set_input(node, names, value):
    for name in names:
        if name in node.inputs:
            node.inputs[name].default_value = value
            return


def paint(mats, hex_color):
    rgba = hex_to_linear(hex_color)
    for m in mats:
        n = principled(m)
        if not n:
            continue
        base = n.inputs["Base Color"]
        for link in list(base.links):            # rang tekstura bilan berilgan bo'lsa — uzamiz
            m.node_tree.links.remove(link)
        base.default_value = rgba
        set_input(n, ["Metallic"], 0.35)
        set_input(n, ["Roughness"], 0.28)
        set_input(n, ["Coat Weight", "Clearcoat"], 0.7)      # Blender 4.x / 3.x
        set_input(n, ["Coat Roughness", "Clearcoat Roughness"], 0.05)


def setup_scene(lo, hi):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    try:  # GPU (RTX) bo'lsa — tezroq
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for dev_type in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = dev_type
                prefs.get_devices()
                if any(d.type == dev_type for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = True
                    sc.cycles.device = "GPU"
                    print(f"GPU ishlatiladi: {dev_type}")
                    break
            except Exception:
                pass
    except Exception:
        pass

    sc.render.resolution_x, sc.render.resolution_y = WIDTH, HEIGHT
    sc.render.film_transparent = True

    # Atrof yorug'ligi (osmon)
    world = bpy.data.worlds.new("Sky")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.85, 0.88, 0.92, 1)
    bg.inputs["Strength"].default_value = 0.9
    sc.world = world

    # Yerdagi soya uchun ko'rinmas pol
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    bpy.context.active_object.is_shadow_catcher = True

    length = hi.x - lo.x
    height = hi.z - lo.z

    def area_light(name, loc, energy, size):
        data = bpy.data.lights.new(name, "AREA")
        data.energy, data.size = energy, size
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        sc.collection.objects.link(obj)
        direction = Vector((0, 0, height * 0.4)) - obj.location
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    area_light("Key", (length * 0.9, -length * 1.1, height * 3), 1500, 5)
    area_light("Fill", (-length * 1.0, -length * 0.8, height * 2), 500, 6)
    area_light("Top", (0, 0, height * 4), 800, 8)

    # Kamera: oldi-chap tomondan, 3/4 burchak
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 50
    cam = bpy.data.objects.new("Cam", cam_data)
    sc.collection.objects.link(cam)
    cam.location = Vector((length * 1.15, -length * 1.35, height * 1.05))
    target = Vector((0, 0, height * 0.42))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    # Mashina kadrga to'liq sig'sin (fon rejimida ham ishlaydigan usul)
    bpy.context.view_layer.update()
    coords = []
    for o in meshes():
        if o.is_shadow_catcher:
            continue
        for c in o.bound_box:
            coords.extend(o.matrix_world @ Vector(c))
    fit, _ = cam.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), coords)
    cam.location = target + (fit - target) * 1.12   # chetlarda ozgina bo'sh joy

    # Siqilgan format: WEBP (shaffof fon bilan), bo'lmasa PNG
    try:
        sc.render.image_settings.file_format = "WEBP"
        sc.render.image_settings.color_mode = "RGBA"
        sc.render.image_settings.quality = 85
        return ".webp"
    except TypeError:
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_mode = "RGBA"
        sc.render.image_settings.compression = 90
        return ".png"


def write_index():
    files = sorted(f for f in os.listdir(OUT_DIR) if re.match(r"^[a-z0-9]+_[a-z_]+\.(webp|png)$", f))
    lines = [
        "// AVTOMATIK YARATILADI — qo'lda o'zgartirmang.",
        "// tools/render_cars.py har safar ishga tushganda shu faylni qayta yozadi.",
        "// Kalit: \"<model>_<rang>\", masalan \"cobalt_oq\".",
        "",
        "const CAR_IMAGES: Record<string, number> = {",
    ]
    for f in files:
        key = os.path.splitext(f)[0]
        lines.append(f"  {key}: require('./{f}'),")
    lines += ["};", "", "export default CAR_IMAGES;", ""]
    with open(os.path.join(OUT_DIR, "index.ts"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    print(f"index.ts yangilandi: {len(files)} ta rasm")


# ---------------------------------------------------------------- asosiy
def main():
    only, only_colors = args()
    os.makedirs(OUT_DIR, exist_ok=True)
    if not os.path.isdir(MODELS_DIR):
        print(f"XATO: {MODELS_DIR} papkasi yo'q. 3D modellarni shu yerga qo'ying.")
        return

    model_files = [f for f in sorted(os.listdir(MODELS_DIR))
                   if os.path.splitext(f)[1].lower() in (".glb", ".gltf", ".fbx", ".obj")]
    if not model_files:
        print("XATO: car_models papkasida .glb/.fbx/.obj fayl topilmadi.")
        return

    for fname in model_files:
        key = os.path.splitext(fname)[0].lower()
        if only and key not in only:
            continue
        print(f"\n=== {key} ===")
        bpy.ops.wm.read_factory_settings(use_empty=True)
        cfg = read_json(os.path.join(MODELS_DIR, key + ".json"))
        import_model(os.path.join(MODELS_DIR, fname))
        lo, hi = normalize(cfg)
        mats = find_paint_materials(cfg)
        if not mats:
            print(f"  OGOHLANTIRISH: kuzov materiali topilmadi — {key}.json da 'paint' ni yozing")
            continue
        print("  Kuzov materiallari:", ", ".join(m.name for m in mats))
        print("  Barcha materiallar:", ", ".join(sorted({m.name for o in meshes() for m in o.data.materials if m})))
        ext = setup_scene(lo, hi)

        for color_key, hex_color in COLORS:
            if only_colors and color_key not in only_colors:
                continue
            paint(mats, hex_color)
            out = os.path.join(OUT_DIR, f"{key}_{color_key}{ext}")
            bpy.context.scene.render.filepath = out
            bpy.ops.render.render(write_still=True)
            print(f"  ✓ {os.path.basename(out)}")

    write_index()


main()
