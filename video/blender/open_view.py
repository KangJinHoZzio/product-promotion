# Blender 창을 카메라 시점, 재질 미리보기로 연다
import bpy
def go():
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type == "VIEW_3D":
                s = a.spaces.active; s.shading.type = "MATERIAL"; s.shading.use_scene_lights = True; s.shading.use_scene_world = True
                s.region_3d.view_perspective = "CAMERA"; s.overlay.show_overlays = False
    return None
bpy.app.timers.register(go, first_interval=1.0)
