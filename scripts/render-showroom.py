"""One-time local Cycles production. Run with Blender --background --python.
No Blender process is needed by the website. Only completed media is published.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import sys
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--asset', default='corolla-grande')
parser.add_argument('--samples', type=int, default=32)
parser.add_argument('--width', type=int, default=3840)
parser.add_argument('--finish', default='#e7e1d8', help='sRGB hex; must match a configured live paint finish')
parser.add_argument('--environment', choices=['studio', 'daylight', 'night'], default='studio')
parser.add_argument('--views', nargs='+', choices=['hero', 'rear', 'cabin'], default=['hero', 'rear'])
parser.add_argument('--bake-stage', action='store_true')
parser.add_argument('--video', action='store_true')
parser.add_argument('--video-only', action='store_true', help='Render only a film; requires an existing preview for this configuration')
parser.add_argument('--device', choices=['AUTO', 'CPU'], default='AUTO')
parser.add_argument('--video-width', type=int, default=1280)
parser.add_argument('--video-samples', type=int, default=8)
parser.add_argument('--smoke', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
if args.video_only:
    args.video, args.views = True, []
if len(args.finish) != 7 or args.finish[0] != '#' or any(c not in '0123456789abcdef' for c in args.finish[1:].lower()):
    raise ValueError('Finish must be an sRGB hex color such as #e7e1d8')
args.finish = args.finish.lower()
if min(args.width, args.video_width, args.samples, args.video_samples) <= 0:
    raise ValueError('Image dimensions and sample counts must be positive')
root = Path(__file__).resolve().parent.parent
registry = json.loads((root / 'src/lib/showroom/vehicle-assets.json').read_text())
asset = next(a for a in registry['assets'] if a['catalogSlug'] == args.asset)
if asset['mode'] != 'native':
    raise ValueError('Offline rendering requires an authorized local native asset, not viewer extraction.')
model_path = (root / 'public' / asset['url'].lstrip('/')).resolve()
if not model_path.is_relative_to(root / 'public/models'):
    raise ValueError('Model must remain inside public/models')
source_hash = hashlib.sha256(model_path.read_bytes()).hexdigest()
if source_hash != asset['sha256']:
    raise ValueError('Registry checksum does not match the source model. Reinspect before rendering.')
profile_path = root / 'src/lib/showroom/render-profile.json'
profile = json.loads(profile_path.read_text())
configuration = '' if args.finish == '#e7e1d8' and args.environment == 'studio' else f'/{args.finish[1:]}-{args.environment}'
media_base = f'/renders/{asset["id"]}{configuration}'
media_id = asset['id'] + configuration.replace('/', '-')
out = root / ('render-work/smoke' if args.smoke else 'public' + media_base)
out.mkdir(parents=True, exist_ok=True)

def linear(hex_color):
    values = [int(hex_color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values)

def material(name, color, roughness=.4, metalness=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*linear(color), 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metalness
    return m

def xyz(position):
    # Shared showroom coordinates: Three Y-up, front +Z -> Blender Z-up.
    return (position[0], -position[2], position[1])

def box(name, position, size, mat, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(position))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = (size[0], size[2], size[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new('Soft architectural edges', 'BEVEL')
        modifier.width, modifier.segments = bevel, 3
        obj.modifiers.new('Weighted surface normals', 'WEIGHTED_NORMAL')
    return obj

def area(name, position, target, power, size, color='#F5EFE6', size_y=None):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy, light.shape, light.size = power, 'RECTANGLE', size
    light.size_y = size_y or size
    light.color = linear(color)
    obj = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz(position)
    obj.rotation_euler = (Vector(xyz(target)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
if args.device == 'AUTO' and not args.smoke:
    preferences = bpy.context.preferences.addons['cycles'].preferences
    for backend in ['OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL']:
        try:
            preferences.compute_device_type = backend
            preferences.get_devices()
            available = [device for device in preferences.devices if device.type == backend]
            if available:
                for device in preferences.devices:
                    device.use = device in available
                scene.cycles.device = 'GPU'
                print('Offline render device:', backend, available[0].name)
                break
        except (TypeError, RuntimeError):
            continue
scene.cycles.samples = 2 if args.smoke else args.samples
scene.cycles.use_denoising = True
scene.cycles.adaptive_threshold = .025
scene.cycles.max_bounces = 8
scene.render.threads_mode = 'FIXED'
scene.render.threads = min(8, os.cpu_count() or 4)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.film_transparent = False

bpy.ops.import_scene.gltf(filepath=str(model_path))
vehicle_objects = list(bpy.context.scene.objects)
alignment = bpy.data.objects.new('Showroom alignment', None)
bpy.context.collection.objects.link(alignment)
for obj in vehicle_objects:
    if obj.parent is None:
        obj.parent = alignment
alignment.rotation_euler.z = asset.get('rotationY', 0)
bpy.context.view_layer.update()
corners = [obj.matrix_world @ Vector(c) for obj in vehicle_objects if obj.type == 'MESH' for c in obj.bound_box]
alignment.location = (-(min(c.x for c in corners) + max(c.x for c in corners))/2,
                      -(min(c.y for c in corners) + max(c.y for c in corners))/2,
                      -min(c.z for c in corners))
bpy.context.view_layer.update()

for mat in list(bpy.data.materials):
    if not mat.use_nodes:
        continue
    node = mat.node_tree.nodes.get('Principled BSDF')
    if not node:
        continue
    if mat.name in asset.get('paintMaterials', []):
        node.inputs['Base Color'].default_value = (*linear(args.finish), 1)
        node.inputs['Metallic'].default_value = profile['paint']['metalness']
        node.inputs['Roughness'].default_value = profile['paint']['roughness']
        node.inputs['Coat Weight'].default_value = profile['paint']['clearcoat']
        node.inputs['Coat Roughness'].default_value = profile['paint']['clearcoatRoughness']
    if mat.name in asset.get('glassMaterials', []):
        node.inputs['Alpha'].default_value = .13 if mat.name == 'Lens_Clear' else .2
        node.inputs['Roughness'].default_value = .08
        node.inputs['Base Color'].default_value = (*linear('#a2b4b7'), 1)
    if any(name in mat.name for name in ['Chrome', 'Rim', 'Reflector']):
        node.inputs['Metallic'].default_value = .85
        node.inputs['Roughness'].default_value = .23

stage = profile['stage']
floor_color = '#8b7b66' if args.environment == 'daylight' else stage['floorColor']
floor_mat = material('Walnut polished stone', floor_color, stage['floorRoughness'], stage['floorMetalness'])
bpy.ops.mesh.primitive_plane_add(size=stage['floorSize'], location=(0, 0, -.035))
floor = bpy.context.object
floor.name = 'Static showroom floor'
floor.data.materials.append(floor_mat)
wall = material('Espresso architecture', stage['wallColor'], .65)
bronze = material('Brushed bronze', stage['bronze'], .32, .7)
box('Back wall', [0, 3.5, -7], [18, 7, .25], wall)
for x in [-6, 6]:
    box('Walnut pier', [x, 2.8, -4], [.5, 5.6, .5], wall)
    box('Bronze reveal', [x - .27, 2.8, -3.72], [.035, 5.2, .035], bronze, .008)
area('Overhead softbox', [0, 5, 0], [0, 0, 0], 1400, 4, '#fff0d9', 8)
area('Left strip', [-5, 2.5, 0], [0, .8, 0], 650, 6, '#B58B60', 1)
area('Right strip', [5, 3, -3], [0, .8, 0], 1100, 8, '#ffffff', 1)
for light in bpy.data.lights:
    light.energy *= {'studio': 1, 'daylight': 1.2, 'night': .25}[args.environment]

world = bpy.data.worlds.new('Local studio HDRI')
world.use_nodes = True
scene.world = world
nodes = world.node_tree.nodes
texture = nodes.new('ShaderNodeTexEnvironment')
texture.image = bpy.data.images.load(str(root / 'public' / profile['hdri'].lstrip('/')))
world.node_tree.links.new(texture.outputs['Color'], nodes['Background'].inputs['Color'])
nodes['Background'].inputs['Strength'].default_value = profile['environment'][args.environment]

bpy.ops.object.camera_add(location=xyz([6, 2.8, 7.5]))
camera = bpy.context.object
camera.name = 'Showroom editorial camera'
scene.camera = camera
camera.data.lens = 48
camera.data.clip_start = .02

if args.bake_stage:
    # Only static architecture contributes. Never bake a closed door or car shadow
    # into the static floor: those would remain visible when the car moves.
    for obj in vehicle_objects:
        obj.hide_render = True
    bpy.ops.object.select_all(action='DESELECT')
    floor.select_set(True)
    bpy.context.view_layer.objects.active = floor
    image = bpy.data.images.new('Static architecture AO', width=64 if args.smoke else 1024, height=64 if args.smoke else 1024)
    image.colorspace_settings.name = 'Non-Color'
    texture_node = floor_mat.node_tree.nodes.new('ShaderNodeTexImage')
    texture_node.image = image
    floor_mat.node_tree.nodes.active = texture_node
    scene.render.bake.margin = 8
    bpy.ops.object.bake(type='AO')
    bake_dir = root / ('render-work/smoke/stage' if args.smoke else 'public/renders/stage')
    bake_dir.mkdir(parents=True, exist_ok=True)
    image.filepath_raw, image.file_format = str(bake_dir / 'ao.png'), 'PNG'
    image.save()
    for obj in vehicle_objects:
        obj.hide_render = False
    if not args.smoke:
        profile['bakedStage'] = {'aoMap': '/renders/stage/ao.png', 'size': stage['floorSize'], 'excludesVehicle': True}
        profile_path.write_text(json.dumps(profile, indent=2) + '\n')

manifest_path = root / 'src/lib/showroom/presentation.json'
manifest = json.loads(manifest_path.read_text())

def publish(entry):
    if args.smoke:
        return
    manifest['items'] = [item for item in manifest['items'] if item['id'] != entry['id']]
    manifest['items'].append(entry)
    temp = manifest_path.with_suffix('.tmp')
    temp.write_text(json.dumps(manifest, indent=2) + '\n')
    temp.replace(manifest_path)

def render(view):
    camera.data.type = 'PERSP'
    width = 320 if args.smoke else args.width
    height = round(width * 9 / 16)
    if view == 'hero':
        position, target = [6, 2.8, 7.5], [0, .75, 0]
        label = 'Front three-quarter'
    elif view == 'rear':
        position, target = [-5.5, 2.4, -6], [0, .75, 0]
        label = 'Rear three-quarter'
    else:
        eye = bpy.data.objects.get(asset.get('eyepointNode', ''))
        if not eye:
            raise ValueError('No inspected interior camera anchor')
        camera.data.type = 'PANO'
        camera.data.panorama_type = 'EQUIRECTANGULAR'
        camera.location = eye.matrix_world.translation
        camera.rotation_euler = (Vector((0, -4, camera.location.z)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
        width, height = (320, 160) if args.smoke else (4096, 2048)
        label = 'Cabin · limited reference detail'
    if view != 'cabin':
        camera.location = xyz(position)
        camera.rotation_euler = (Vector(xyz(target)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(out / f'{view}.png')
    bpy.ops.render.render(write_still=True)
    # Derive web delivery from actual rendered pixels, never upscale.
    result = bpy.data.images.load(str(out / f'{view}.png'), check_existing=False)
    result.pixels[0]  # Materialize the lazy source before changing its output path.
    result.pack()
    result.file_format = 'JPEG'
    result.filepath_raw = str(out / f'{view}-4k.jpg')
    result.save()
    result.scale(min(1600, width), round(height * min(1600, width) / width))
    result.filepath_raw = str(out / f'{view}-preview.jpg')
    result.save()
    bpy.data.images.remove(result)
    publish({'id': f'{media_id}-{view}', 'assetId': asset['id'], 'sourceSha256': source_hash, 'lookVersion': profile['version'],
             'kind': 'panorama' if view == 'cabin' else 'still', 'label': label,
             'src': f'{media_base}/{view}-4k.jpg', 'preview': f'{media_base}/{view}-preview.jpg',
             'width': width, 'height': height, 'finish': args.finish, 'environment': args.environment,
             'renderer': f'Blender {bpy.app.version_string} / Cycles', 'samples': scene.cycles.samples,
             'credit': 'Armored Wave / OpenX Assets · 2014 reference; trim differs'})

for view in args.views:
    render(view)

if args.video:
    # A real camera orbit, not an image sequence presented as interactive 3D.
    camera.data.type = 'PERSP'
    scene.render.resolution_x, scene.render.resolution_y = (320, 180) if args.smoke else (args.video_width, round(args.video_width * 9 / 16))
    scene.cycles.samples = 2 if args.smoke else args.video_samples
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 1, 2 if args.smoke else 72
    target = Vector(xyz([0, .75, 0]))
    for frame, angle in [(1, .55), (scene.frame_end, 1.0)]:
        camera.location = (9 * math.sin(angle), -9 * math.cos(angle), 2.5)
        camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
        camera.keyframe_insert('location', frame=frame)
        camera.keyframe_insert('rotation_euler', frame=frame)
    scene.render.image_settings.file_format = 'FFMPEG'
    scene.render.ffmpeg.format, scene.render.ffmpeg.codec = 'MPEG4', 'H264'
    scene.render.ffmpeg.constant_rate_factor = 'HIGH'
    poster = next((view for view in ['hero', *args.views] if (out / f'{view}-preview.jpg').exists()), None)
    if not poster:
        raise ValueError('Render at least one still for this configuration before creating the film')
    scene.render.filepath = str(out / 'cinematic-pending.mp4')
    bpy.ops.render.render(animation=True)
    (out / 'cinematic-pending.mp4').replace(out / 'cinematic.mp4')
    publish({'id': f'{media_id}-film', 'assetId': asset['id'], 'sourceSha256': source_hash, 'lookVersion': profile['version'],
             'kind': 'video', 'label': 'Atelier camera study', 'src': f'{media_base}/cinematic.mp4',
             'preview': f'{media_base}/{poster}-preview.jpg', 'width': scene.render.resolution_x, 'height': scene.render.resolution_y,
             'finish': args.finish, 'environment': args.environment, 'renderer': f'Blender {bpy.app.version_string} / Cycles',
             'samples': scene.cycles.samples, 'credit': 'Armored Wave / OpenX Assets · 2014 reference; trim differs'})

work = root / 'render-work'
work.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(work / 'showroom.blend'))
print('Hybrid render job completed. Website serves only the published static files.')
