r"""
Skrip Blender Python (bpy) - Animasi 3D Anime Cel-Shaded SOP Portal Kementerian PU
Kompatibel dengan Blender 3.x, 4.x, dan 5.x

Cara Menjalankan di Blender:
1. Buka Blender -> pilih tab "Scripting" di bagian atas.
2. Klik "Open" -> pilih file: e:\Program\program PU\project-pu\blender_sop_pu.py
3. Klik tombol "Run Script" (ikon Play) untuk membangun adegan 3D bergaya anime.
4. Tekan Numpad 0 di 3D Viewport, ubah Viewport Shading ke "Material Preview" / "Rendered", lalu tekan Spasi.
5. Tekan Ctrl+F12 untuk render menjadi video MP4 (lengkap dengan garis tepi anime Freestyle).
"""

import bpy
import math
from mathutils import Vector


def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def make_material(name, color, emission_strength=0.0):
    """Material Cel-Shaded / Toon ala Anime (Diffuse -> ShaderToRGB -> ColorRamp Constant)."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (450, 0)

    if emission_strength > 0:
        emis = nt.nodes.new("ShaderNodeEmission")
        emis.location = (200, 0)
        emis.inputs["Color"].default_value = (*color, 1.0)
        emis.inputs["Strength"].default_value = emission_strength
        nt.links.new(emis.outputs["Emission"], out.inputs["Surface"])
        return mat

    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.location = (-350, 0)
    diffuse.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)

    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    s2rgb.location = (-150, 0)

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (80, 0)
    ramp.color_ramp.interpolation = 'CONSTANT'

    # Warna bayangan anime (sedikit lebih dingin & gelap) vs warna terang utama
    shadow_col = (max(0.0, color[0] * 0.55), max(0.0, color[1] * 0.58), min(1.0, color[2] * 0.72), 1.0)
    lit_col = (*color, 1.0)

    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = shadow_col
    ramp.color_ramp.elements[1].position = 0.38
    ramp.color_ramp.elements[1].color = lit_col

    nt.links.new(diffuse.outputs["BSDF"], s2rgb.inputs["Shader"])
    nt.links.new(s2rgb.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], out.inputs["Surface"])
    return mat


def add_box(name, loc, scale, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_sphere(name, loc, scale, mat, segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=16, radius=0.5, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cylinder(name, loc, scale, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.5, depth=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    return obj


def build_environment(mats):
    add_box("Jalan_Aspal", (0, 0, -0.05), (40, 30, 0.1), mats["asphalt"])
    add_box("Trotoar", (0, 6.5, 0.08), (26, 7, 0.16), mats["concrete"])

    for i in range(-4, 5):
        add_box(f"Marka_{i}", (i * 3.2, -1.5, 0.01), (1.6, 0.18, 0.02), mats["gold"])

    # Gedung Utama Kementerian PU
    add_box("Gedung_Podium", (0, 12.0, 1.6), (14.0, 5.5, 3.2), mats["wall"])
    add_box("Gedung_Menara", (0, 12.5, 5.8), (10.0, 4.5, 5.6), mats["navy"])
    add_box("Gedung_Atap_Emas", (0, 12.5, 8.75), (10.3, 4.7, 0.32), mats["gold"])
    add_box("Kanopi_Pintu", (0, 8.8, 2.2), (4.6, 2.0, 0.25), mats["navy"])
    add_box("Tiang_Kanopi_L", (-1.9, 8.1, 1.1), (0.25, 0.25, 2.2), mats["gold"])
    add_box("Tiang_Kanopi_R", (1.9, 8.1, 1.1), (0.25, 0.25, 2.2), mats["gold"])

    for row in range(4):
        for col in range(-3, 4):
            add_box(
                f"Jendela_{row}_{col}",
                (col * 1.25, 10.22, 3.8 + row * 1.15),
                (0.85, 0.08, 0.72),
                mats["glass"]
            )


def build_character(prefix, base_loc, jacket_mat, accent_mat, mats, facing_angle=0.0):
    root = bpy.data.objects.new(f"{prefix}_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = base_loc
    root.rotation_euler = (0, 0, facing_angle)

    def attach(obj):
        obj.parent = root
        return obj

    attach(add_cylinder(f"{prefix}_Kaki_L", (-0.16, 0, 0.45), (0.2, 0.2, 0.9), mats["pants"]))
    attach(add_cylinder(f"{prefix}_Kaki_R", (0.16, 0, 0.45), (0.2, 0.2, 0.9), mats["pants"]))

    torso = attach(add_box(f"{prefix}_Badan", (0, 0, 1.28), (0.58, 0.32, 0.82), jacket_mat))
    attach(add_box(f"{prefix}_Strip_Aksen", (0, -0.165, 1.28), (0.12, 0.02, 0.78), accent_mat))
    attach(add_box(f"{prefix}_ID_Card", (0.16, -0.175, 1.32), (0.12, 0.02, 0.16), mats["white"]))

    head = attach(add_sphere(f"{prefix}_Kepala", (0, 0, 1.94), (0.44, 0.42, 0.48), mats["skin"]))
    attach(add_sphere(f"{prefix}_Rambut", (0, 0.03, 2.02), (0.47, 0.46, 0.44), mats["hair"]))

    # Mata anime + kilauan putih kecil
    attach(add_sphere(f"{prefix}_Mata_L", (-0.09, -0.19, 1.94), (0.07, 0.04, 0.08), mats["hair"]))
    attach(add_sphere(f"{prefix}_Mata_R", (0.09, -0.19, 1.94), (0.07, 0.04, 0.08), mats["hair"]))
    attach(add_sphere(f"{prefix}_Kilau_L", (-0.10, -0.21, 1.96), (0.025, 0.02, 0.025), mats["white"]))
    attach(add_sphere(f"{prefix}_Kilau_R", (0.08, -0.21, 1.96), (0.025, 0.02, 0.025), mats["white"]))

    arm_l = attach(add_cylinder(f"{prefix}_Lengan_L", (-0.38, 0, 1.32), (0.16, 0.16, 0.68), jacket_mat))
    arm_r = attach(add_cylinder(f"{prefix}_Lengan_R", (0.38, 0, 1.32), (0.16, 0.16, 0.68), jacket_mat))

    return {"root": root, "torso": torso, "head": head, "arm_l": arm_l, "arm_r": arm_r}


def setup_lighting_and_world():
    world = bpy.data.worlds.new("PU_Morning_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.36, 0.58, 0.90, 1.0)
        bg.inputs["Strength"].default_value = 0.9

    bpy.ops.object.light_add(type='SUN', location=(10, -10, 14))
    sun = bpy.context.active_object
    sun.name = "Matahari_Pagi"
    sun.data.energy = 3.6
    sun.data.color = (1.0, 0.92, 0.78)
    sun.rotation_euler = (math.radians(52), math.radians(15), math.radians(-35))


def aim_camera_at(cam, target_pt):
    direction = Vector(target_pt) - cam.location
    rot_quat = direction.to_track_quat('-Z', 'Y')
    cam.rotation_euler = rot_quat.to_euler()


def animate_scene(pegawai, tamu, emblem, cam):
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 360
    scene.render.fps = 24

    for frame in range(1, 361, 24):
        phase = math.sin(frame * 0.12)
        pegawai["head"].rotation_euler = (phase * 0.06, 0, math.sin(frame * 0.05) * 0.12)
        pegawai["head"].keyframe_insert(data_path="rotation_euler", frame=frame)

        pegawai["arm_r"].rotation_euler = (-0.5 + phase * 0.18, 0, 0)
        pegawai["arm_r"].keyframe_insert(data_path="rotation_euler", frame=frame)

        tamu["head"].rotation_euler = (-0.12 + phase * 0.05, 0, 0)
        tamu["head"].keyframe_insert(data_path="rotation_euler", frame=frame)

    for frame in (1, 120, 240, 360):
        emblem.rotation_euler = (0, 0, math.radians(frame * 1.5))
        emblem.location.z = 2.6 + math.sin(frame * 0.05) * 0.15
        emblem.keyframe_insert(data_path="rotation_euler", frame=frame)
        emblem.keyframe_insert(data_path="location", frame=frame)

    keyframes = [
        (1,   (-7.5, -9.0, 1.4),  (0.0, 10.0, 4.2)),
        (110, (-3.0, -5.5, 2.4),  (0.0, 10.0, 4.5)),
        (125, (-2.8, -1.8, 1.85), (0.0, 3.8, 1.55)),
        (235, (0.2,  -1.5, 1.85), (0.0, 3.8, 1.65)),
        (250, (2.6,  0.5,  1.95), (-0.8, 4.0, 1.65)),
        (360, (1.4,  1.2,  1.85), (-0.8, 4.0, 1.80)),
    ]
    for f, pos, target in keyframes:
        cam.location = pos
        aim_camera_at(cam, target)
        cam.keyframe_insert(data_path="location", frame=f)
        cam.keyframe_insert(data_path="rotation_euler", frame=f)


def configure_render():
    scene = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    if "BLENDER_EEVEE_NEXT" in engines:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in engines:
        scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720

    # Gaya Anime: Garis tepi Freestyle + warna Standard agar cel-shading tajam
    scene.render.use_freestyle = True
    scene.render.line_thickness = 1.6
    try:
        scene.view_settings.view_transform = 'Standard'
    except Exception:
        pass

    img_settings = scene.render.image_settings
    if hasattr(img_settings, "media_type"):
        media_items = [e.identifier for e in img_settings.bl_rna.properties["media_type"].enum_items]
        if "VIDEO" in media_items:
            img_settings.media_type = "VIDEO"
    else:
        fmt_items = [e.identifier for e in img_settings.bl_rna.properties["file_format"].enum_items]
        if "FFMPEG" in fmt_items:
            img_settings.file_format = "FFMPEG"

    if hasattr(scene.render, "ffmpeg"):
        scene.render.ffmpeg.format = 'MPEG4'
        scene.render.ffmpeg.codec = 'H264'
    scene.render.filepath = r"e:\Program\program PU\project-pu\video-3d.mp4"


def main():
    clear_scene()

    mats = {
        "navy":     make_material("PU_Navy", (0.05, 0.17, 0.33)),
        "gold":     make_material("PU_Gold", (0.98, 0.74, 0.17)),
        "wall":     make_material("Dinding_Kantor", (0.86, 0.89, 0.93)),
        "concrete": make_material("Trotoar", (0.55, 0.58, 0.62)),
        "asphalt":  make_material("Aspal_Basah", (0.09, 0.11, 0.15)),
        "glass":    make_material("Kaca_Hangat", (0.95, 0.80, 0.45), emission_strength=1.4),
        "skin":     make_material("Kulit", (0.99, 0.84, 0.72)),
        "hair":     make_material("Rambut", (0.06, 0.07, 0.10)),
        "pants":    make_material("Celana", (0.10, 0.12, 0.18)),
        "casual":   make_material("Jaket_Tamu", (0.28, 0.36, 0.48)),
        "cyan":     make_material("Aksen_Biru", (0.22, 0.74, 0.97), emission_strength=1.2),
        "white":    make_material("Putih", (0.96, 0.97, 0.99)),
    }

    build_environment(mats)

    pegawai = build_character("Pegawai_PU", (-1.1, 4.0, 0.16), mats["navy"], mats["gold"], mats, facing_angle=0.25)
    tamu = build_character("Tamu_Warga", (1.2, 3.8, 0.16), mats["casual"], mats["cyan"], mats, facing_angle=-0.35)
    hp = add_box("HP_Tamu", (0.38, -0.25, 1.38), (0.10, 0.03, 0.18), mats["cyan"], rot=(0.6, 0, 0))
    hp.parent = tamu["root"]

    add_box("Meja_Kerja", (-1.1, 3.1, 0.58), (1.3, 0.65, 0.82), mats["concrete"])
    add_box("Laptop_Base", (-1.1, 3.05, 1.02), (0.45, 0.32, 0.03), mats["pants"])
    add_box("Laptop_Screen", (-1.1, 3.20, 1.18), (0.45, 0.02, 0.30), mats["cyan"], rot=(-0.2, 0, 0))

    emblem = add_box("Emblem_SPBE_3D", (-1.1, 4.0, 2.6), (0.42, 0.42, 0.42), mats["gold"], rot=(0.5, 0.5, 0))

    setup_lighting_and_world()

    bpy.ops.object.camera_add(location=(-7.5, -9.0, 1.4))
    cam = bpy.context.active_object
    cam.name = "Kamera_Sinematik"
    cam.data.lens = 38.0
    bpy.context.scene.camera = cam

    animate_scene(pegawai, tamu, emblem, cam)
    configure_render()
    print("Selesai! Adegan 3D Anime Cel-Shaded SOP Kementerian PU berhasil dibuat.")


if __name__ == "__main__":
    main()
