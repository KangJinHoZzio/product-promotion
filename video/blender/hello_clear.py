"""Hello Clear 이어폰 3D 장면 (Blender Cycles).
사용: blender -b --factory-startup -P blender/hello_clear.py -- <장면 1~5, 61 지하철, 62 카페, 63 거리, 7 부품 펼치기> <시작> <끝> <간격> <샘플수> <해상도%> <출력 폴더>
프레임 번호는 장면 안에서 0부터 센다. 모양은 거리 함수(SDF)로 만들어 곡면이 매끈하다.
"""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector, Euler

shot, f0, f1, step, samples, pct, out = sys.argv[sys.argv.index("--") + 1:]
shot, f0, f1, step = int(shot), int(f0), int(f1), int(step)
LENGTH = {1: 45, 2: 45, 3: 75, 4: 60, 5: 75, 61: 60, 62: 60, 63: 60, 7: 150}[shot]
LONG = os.environ.get("HELLO_CUT") == "30"  # 30초판은 장면이 더 길다
if LONG: LENGTH = {1: 90, 2: 60, 3: 150, 4: 120, 5: 150}.get(shot, LENGTH)
BRIGHT = shot in (3, 4, 5, 7)
PLACE = {61: "subway", 62: "cafe", 63: "street"}.get(shot)
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

# ---------------------------------------------------------------- 거리 함수
def length(*v): return np.sqrt(sum(a * a for a in v))
def ellipsoid(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]
    k0 = length(*q); k1 = length(*[q[i] / r[i] for i in range(3)])
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def capsule(p, a, b, r):
    ab = [b[i] - a[i] for i in range(3)]
    h = np.clip(sum((p[i] - a[i]) * ab[i] for i in range(3)) / sum(k * k for k in ab), 0, 1)
    return length(*[p[i] - a[i] - ab[i] * h for i in range(3)]) - r
def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)

def body(p):
    x, y, z = p
    head = ellipsoid(p, (0, 0.05, 0), (1.12, 0.82, 1.12))
    q = (x, y * 1.18, z)
    stem = capsule(q, (0, 0, -0.4), (0.13, 0, -2.85), 0.5)
    neck = capsule(p, (0.3, 0.35, 0), (0.85, 1.0, 0.03), 0.52)
    return smin(smin(head, stem, 0.5), neck, 0.35)
def core(p): return smax(body(p) + 0.17, -(p[1] + 0.22), 0.06)

def pill(p): return capsule((p[0], p[1], p[2] / 0.92), (-1.45, 0, 0), (1.45, 0, 0), 1.85) * 0.92
def base_shell(p):
    d = pill(p)
    return smax(smax(d, -(d + 0.13), 0.05), p[2], 0.05)
def lid_shell(p):
    d = pill(p)
    return smax(smax(d, -(d + 0.13), 0.05), -(p[2] - 0.05), 0.05)
WELL = 1.32
def tray(p):
    s = smax(pill(p) + 0.2, p[2] + 0.1, 0.1)
    for x in (-WELL, WELL):
        s = smax(s, -ellipsoid(p, (x, 0.0, 0.1), (0.86, 0.72, 0.8)), 0.1)
    return s

def surface(fn, lo, hi, h, name, mat, flip=False):
    """거리 함수의 0 높이 면을 메시로 뽑고, 꼭짓점을 실제 면에 다시 붙인다."""
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]
    g = np.meshgrid(*ax, indexing="ij")
    s = fn(g) < 0
    n = s.shape
    corners = sum(s[i:n[0] - 1 + i, j:n[1] - 1 + j, k:n[2] - 1 + k].astype(int) for i in (0, 1) for j in (0, 1) for k in (0, 1))
    active = (corners > 0) & (corners < 8)
    idx = np.full(active.shape, -1); idx[active] = np.arange(active.sum())
    cells = np.argwhere(active)
    v = np.stack([ax[i][cells[:, i]] + h / 2 for i in range(3)])
    quads = []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        sl0 = [slice(None)] * 3; sl1 = [slice(None)] * 3
        sl0[a] = slice(0, -1); sl1[a] = slice(1, None)
        A, B = s[tuple(sl0)], s[tuple(sl1)]
        e = np.argwhere(A != B)
        e = e[(e[:, b] > 0) & (e[:, c] > 0) & (e[:, b] < n[b] - 1) & (e[:, c] < n[c] - 1)]
        inside = A[tuple(e.T)]
        def cell(db, dc):
            q = e.copy(); q[:, b] -= db; q[:, c] -= dc
            return idx[tuple(q.T)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1)
        q[~inside] = q[~inside][:, ::-1]
        quads.append(q)
    quads = np.concatenate(quads)
    def project(v, rounds):
        for _ in range(rounds):
            d = fn(v); eps = 1e-3; grad = []
            for i in range(3):
                w = [v[0], v[1], v[2]]; w[i] = v[i] + eps; up = fn(w)
                w[i] = v[i] - eps; grad.append((up - fn(w)) / (2 * eps))
            grad = np.stack(grad); g2 = np.maximum((grad ** 2).sum(0), 0.05)
            v = v - np.clip(d / g2, -h, h) * grad
        return v
    v = project(v, 4)
    for _ in range(4):  # 간격을 고르게 한 뒤 다시 면에 붙인다
        acc = np.zeros_like(v); cnt = np.zeros(v.shape[1])
        for i in range(4):
            for j in (1, 3):
                np.add.at(cnt, quads[:, i], 1)
                for d in range(3): np.add.at(acc[d], quads[:, i], v[d][quads[:, (i + j) % 4]])
        v = project(v * 0.4 + 0.6 * acc / np.maximum(cnt, 1), 2)
    if flip: quads = quads[:, ::-1]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.T.tolist(), [], quads.tolist())
    me.polygons.foreach_set("use_smooth", np.ones(len(quads), bool))
    me.materials.append(mat); me.update()
    return me

# ---------------------------------------------------------------- 재질
def principled(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for k, v in kw.items():
        b.inputs[k.replace("_", " ")].default_value = (*v, 1) if isinstance(v, tuple) else v
    return m, m.node_tree, b
def emission(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    return m, e
def math_node(nt, op, a, b=None, c=None):
    n = nt.nodes.new("ShaderNodeMath"); n.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]

glass, _, _ = principled("투명 몸체", Base_Color=(0.95, 0.985, 1.0), Roughness=0.0, IOR=1.46, Transmission_Weight=1.0)
smoke, _, _ = principled("케이스 투명", Base_Color=(0.80, 0.90, 0.95), Roughness=0.0, IOR=1.46, Transmission_Weight=1.0)
gold, _, _ = principled("금색", Base_Color=(0.95, 0.62, 0.28), Metallic=1.0, Roughness=0.18)
steel, _, _ = principled("은색", Base_Color=(0.72, 0.76, 0.8), Metallic=1.0, Roughness=0.2)
chip, _, _ = principled("칩", Base_Color=(0.012, 0.014, 0.018), Roughness=0.3)
silicone, _, _ = principled("이어팁", Base_Color=(0.055, 0.065, 0.075), Roughness=0.42, Sheen_Weight=0.25)
dark, _, _ = principled("케이스 속", Base_Color=(0.022, 0.034, 0.042), Roughness=0.32, Metallic=0.4)
led, led_e = emission("표시등", (0.25, 0.85, 1.0), 9)

board, nt, b = principled("회로판", Roughness=0.34, Metallic=0.55)
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
uv = nt.nodes.new("ShaderNodeCombineXYZ")
nt.links.new(math_node(nt, "MULTIPLY_ADD", sep.outputs[0], 1 / 3.2, 0.5), uv.inputs[0])
nt.links.new(math_node(nt, "MULTIPLY_ADD", sep.outputs[2], 1 / 5.2, 3.6 / 5.2), uv.inputs[1])
def tex(name):
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(TEX, name + ".png")); t.extension = "EXTEND"
    nt.links.new(uv.outputs[0], t.inputs[0]); return t.outputs[0]
nsep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Normal"], nsep.inputs[0])
front = math_node(nt, "LESS_THAN", nsep.outputs[1], -0.92)
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
sock = [i for i in mix.inputs if i.type == "RGBA"]
nt.links.new(front, mix.inputs[0]); sock[0].default_value = (0.16, 0.2, 0.23, 1)
nt.links.new(tex("circuit"), sock[1])
nt.links.new(next(o for o in mix.outputs if o.type == "RGBA"), b.inputs["Base Color"])
nt.links.new(tex("circuit-glow"), b.inputs["Emission Color"])
pulse = nt.nodes.new("ShaderNodeValue"); glow = nt.nodes.new("ShaderNodeValue")
d = math_node(nt, "DIVIDE", math_node(nt, "SUBTRACT", sep.outputs[2], pulse.outputs[0]), 0.34)
wave = math_node(nt, "EXPONENT", math_node(nt, "MULTIPLY", math_node(nt, "MULTIPLY", d, d), -1))
power = math_node(nt, "ADD", glow.outputs[0], math_node(nt, "MULTIPLY", wave, 16))
nt.links.new(math_node(nt, "MULTIPLY", power, front), b.inputs["Emission Strength"])

# ---------------------------------------------------------------- 모형
def obj(name, data, parent=None):
    o = bpy.data.objects.new(name, data); col.objects.link(o); o.parent = parent; return o
def empty(name, parent=None): return obj(name, None, parent)
def box(name, c, s, mat, parent):
    x, y, z = (k / 2 for k in s)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(a * x, b * y, c_ * z) for a in (-1, 1) for b in (-1, 1) for c_ in (-1, 1)], [],
                   [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    me.materials.append(mat); o = obj(name, me, parent); o.location = c
    m = o.modifiers.new("b", "BEVEL"); m.width = min(s) * 0.18; m.segments = 3
    return o
def lathe(name, prof, mat, seg=96):
    n = len(prof); v = []; f = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(seg):
        j = (i + 1) % seg
        f += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f)
    me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(mat); return me

fine = 0.028 if shot not in (4, 5) else 0.04
lo, hi = (-1.4, -1.1, -3.6), (1.7, 1.8, 1.4)
M_OUT = surface(body, lo, hi, fine, "겉", glass)
M_IN = surface(lambda p: body(p) + 0.075, lo, hi, fine, "안쪽 면", glass, flip=True)
M_CORE = surface(core, lo, hi, fine, "속", board)
tip_prof = [(0.27, 0.95), (0.30, 1.0), (0.36, 1.02), (0.45, 0.97), (0.56, 0.84), (0.66, 0.64), (0.72, 0.42), (0.74, 0.22), (0.72, 0.08), (0.68, 0.03), (0.63, 0.08), (0.60, 0.25), (0.45, 0.4), (0.4, 0.0)]
def chaikin(p, k):
    for _ in range(k):
        q = [p[0]]
        for a, b_ in zip(p, p[1:]): q += [(a[0] * .75 + b_[0] * .25, a[1] * .75 + b_[1] * .25), (a[0] * .25 + b_[0] * .75, a[1] * .25 + b_[1] * .75)]
        p = q + [p[-1]]
    return p
M_TIP = lathe("이어팁", chaikin(tip_prof, 3), silicone)
M_MESH = lathe("노즐 망", [(0.0, 0.86), (0.28, 0.86), (0.28, 0.2)], steel)
M_RING = lathe("금색 고리", chaikin([(0.40, -0.16), (0.555, -0.16), (0.565, -0.12), (0.565, -0.02), (0.555, 0.02), (0.40, 0.02)], 1), gold)

def earbud(name, mirror=False):
    root = empty(name); g = empty(name + " 모형", root)
    if mirror: g.scale.x = -1
    for me in (M_OUT, M_IN, M_CORE): obj(me.name, me, g)
    n = Vector((0.63, 0.77, 0.03)).normalized()
    for me in (M_TIP, M_MESH, M_RING):
        o = obj(me.name, me, g); o.location = Vector((0.85, 1.0, 0.03)) + n * 0.42
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = n.to_track_quat("Z", "Y")
    F = -0.22
    box("주 칩", (0, F - 0.035, 0), (0.42, 0.08, 0.42), chip, g)
    box("칩 뚜껑", (0, F - 0.08, 0), (0.3, 0.02, 0.3), steel, g)
    for x, z, w, h, m in ((-0.12, -1.25, .16, .2, chip), (0.17, -1.62, .13, .2, steel), (-0.02, -2.0, .2, .16, chip), (0.19, -2.32, .1, .14, gold),
                          (-0.52, 0.42, .16, .12, steel), (0.5, 0.45, .14, .14, chip), (-0.6, -0.3, .1, .16, gold), (0.56, -0.28, .13, .1, steel)):
        box("부품", (x, F - 0.025, z), (w, 0.06, h), m, g)
    return root

L, R = earbud("왼쪽"), earbud("오른쪽", True)

# 부품 펼치기: 앞 덮개, 회로판, 충전 코일과 배터리, 스피커, 뒤 몸체, 고리, 이어팁이 한 축으로 벌어진다
parts = []
if shot == 7:
    X = empty("펼친 이어버드"); FACE = -0.08
    def part(o, shift, axis=(0, 1, 0)):
        parts.append((o, o.location.copy(), Vector(axis) * shift)); return o
    def half(sign): return lambda p: smax(smax(body(p), -(body(p) + 0.1), 0.03), sign * (p[1] - FACE), 0.03)
    part(obj("앞 덮개", surface(half(1), lo, hi, 0.025, "앞 덮개", glass), X), -3.9)
    part(obj("뒤 몸체", surface(half(-1), lo, hi, 0.025, "뒤 몸체", glass), X), 3.0)
    plate = empty("회로판 묶음", X); part(plate, -2.1)
    obj("회로판", surface(lambda p: smax(core(p), p[1] + 0.12, 0.03), lo, hi, 0.025, "회로판", board), plate)
    for o in [o for o in L.children_recursive if o.name.startswith(("주 칩", "칩 뚜껑", "부품"))]:
        q = o.copy(); col.objects.link(q); q.parent = plate
    cell = empty("전원 묶음", X); part(cell, -0.55)
    teal, _, _ = principled("배터리", Base_Color=(0.012, 0.13, 0.13), Metallic=0.35, Roughness=0.28)
    obj("배터리", surface(lambda p: capsule(p, (0.03, 0.1, -1.05), (0.12, 0.1, -2.6), 0.29), (-0.6, -0.5, -3.1), (0.7, 0.7, -0.5), 0.025, "배터리", teal), cell)
    for z in (-1.0, -2.64):
        o = obj("배터리 띠", lathe("배터리 띠", [(0.2, -0.05), (0.305, -0.05), (0.305, 0.05), (0.2, 0.05)], gold), cell); o.location = (0.03 + 0.055 * (-z - 1.05), 0.1, z)
    for k in range(9):
        cu = bpy.data.curves.new("코일", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.021; sp = cu.splines.new("POLY"); sp.points.add(95); sp.use_cyclic_u = True
        for i in range(96): a = 2 * math.pi * i / 96; sp.points[i].co = ((0.36 + 0.05 * k) * math.cos(a), 0.05, (0.36 + 0.05 * k) * math.sin(a), 1)
        cu.materials.append(gold); obj("코일", cu, cell)
    drv = empty("스피커 묶음", X); part(drv, 0.95)
    for me in (lathe("스피커 틀", chaikin([(0.0, 0.3), (0.55, 0.3), (0.72, 0.24), (0.8, 0.12), (0.8, -0.1), (0.76, -0.14), (0.68, -0.14), (0.66, -0.08)], 2), steel),
               lathe("진동판", chaikin([(0.66, -0.08), (0.58, -0.16), (0.48, -0.08), (0.42, -0.02), (0.3, 0.03), (0.26, -0.04), (0.14, -0.1), (0.0, -0.12)], 3), gold)):
        o = obj(me.name, me, drv); o.rotation_euler = (math.radians(-90), 0, 0)
    n = Vector((0.63, 0.77, 0.03)).normalized()
    for me, sh in ((M_RING, 4.05), (M_MESH, 4.95), (M_TIP, 4.95)):
        o = obj(me.name, me, X); o.location = Vector((0.85, 1.0, 0.03)) + n * 0.42
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = n.to_track_quat("Z", "Y"); part(o, sh)
lid = hud = None
if shot in (4, 5):
    case = empty("케이스")
    cl, ch = (-3.5, -2.1, -1.95), (3.5, 2.1, 1.95)
    obj("아래 껍데기", surface(base_shell, cl, ch, 0.04, "아래 껍데기", smoke), case)
    obj("받침", surface(tray, cl, ch, 0.04, "받침", dark), case)
    lid = empty("뚜껑 축", case); lid.location = (0, 1.78, 0.03)
    o = obj("뚜껑", surface(lid_shell, cl, ch, 0.04, "뚜껑", smoke), lid); o.location = (0, -1.78, -0.03)
    cu = bpy.data.curves.new("빛 고리", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.022
    sp = cu.splines.new("POLY"); N = 160; sp.points.add(N - 1); sp.use_cyclic_u = True
    for i in range(N):
        a = 2 * math.pi * i / N; c, s = math.cos(a), math.sin(a)
        sp.points[i].co = ((1.45 if c > 0 else -1.45) + 1.52 * c, 1.52 * s, -0.095, 1)
    cu.materials.append(led); obj("빛 고리", cu, case)
    me = bpy.data.meshes.new("표시점"); import bmesh
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.05); bm.to_mesh(me); bm.free()
    me.materials.append(led); o = obj("표시점", me, case); o.location = (0, -1.74, -0.55)

# ---------------------------------------------------------------- 배경과 조명
w = scene.world = bpy.data.worlds.new("w"); w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
tc = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Window"], sep.inputs[0])
cx, cy = {1: (0.55, 0.5), 2: (0.5, 0.52), 3: (0.6, 0.6), 4: (0.5, 0.55), 5: (0.68, 0.5), 7: (0.5, 0.55)}.get(shot, (0.5, 0.5))
dx = math_node(nt, "MULTIPLY", math_node(nt, "SUBTRACT", sep.outputs[0], cx), 1.5)
dy = math_node(nt, "SUBTRACT", sep.outputs[1], cy)
dist = math_node(nt, "SQRT", math_node(nt, "ADD", math_node(nt, "MULTIPLY", dx, dx), math_node(nt, "MULTIPLY", dy, dy)))
ramp = nt.nodes.new("ShaderNodeValToRGB"); nt.links.new(dist, ramp.inputs[0])
cols = [(0, (0.98, 1.0, 1.0)), (0.45, (0.50, 0.84, 0.93)), (1.0, (0.13, 0.50, 0.64))] if BRIGHT else \
       [(0, (0.035, 0.07, 0.10) if shot == 2 else (0.07, 0.045, 0.035)), (0.5, (0.010, 0.02, 0.03)), (1.0, (0.002, 0.004, 0.007))]
el = ramp.color_ramp.elements
el[0].position, el[0].color = cols[0][0], (*cols[0][1], 1); el[1].position, el[1].color = cols[2][0], (*cols[2][1], 1)
e = el.new(cols[1][0]); e.color = (*cols[1][1], 1)
seen = nt.nodes.new("ShaderNodeBackground"); nt.links.new(ramp.outputs[0], seen.inputs[0]); seen.inputs[1].default_value = 2.6 if BRIGHT else 1.0
env = nt.nodes.new("ShaderNodeBackground"); env.inputs[0].default_value = (0.55, 0.75, 0.85, 1); env.inputs[1].default_value = 0.55 if BRIGHT else 0.03
lp = nt.nodes.new("ShaderNodeLightPath"); ms = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(math_node(nt, "MAXIMUM", lp.outputs["Is Camera Ray"], lp.outputs["Is Transmission Ray"]), ms.inputs[0])
nt.links.new(env.outputs[0], ms.inputs[1]); nt.links.new(seen.outputs[0], ms.inputs[2])
nt.links.new(ms.outputs[0], nt.nodes.new("ShaderNodeOutputWorld").inputs[0])

def area(name, loc, target, sx, sy, energy, color):
    l = bpy.data.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size = sx; l.size_y = sy; l.energy = energy; l.color = color
    o = obj(name, l); o.location = loc; o.visible_camera = False
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
k = 1.0 if BRIGHT else 0.55
warm, cool = (1, 0.62, 0.32), (0.45, 0.85, 1.0)
area("위", (0, -1, 9), (0, 0, 0), 9, 3, 900 * k, (1, 1, 1))
key = area("왼쪽 띠", (-7, -5, 2.5), (0, 0, -0.5), 1.4, 8, 700 * k, cool if not BRIGHT else (0.9, 0.97, 1))
rim = area("오른쪽 띠", (7, 2.5, 1), (0, 0, -0.5), 1.6, 8, 900 * k, warm)
area("뒤", (-4, 7, 3), (0, 0, 0), 3, 5, 700 * k, cool)
if BRIGHT: area("앞 채움", (2, -11, 4), (0, 0, 0), 7, 4, 420, (1, 0.97, 0.93))

if PLACE:  # 장소 그림을 뒤에 세운다. 투명한 몸체에도 비친다
    key.data.color, rim.data.color = {"subway": ((0.8, 0.97, 1), (0.6, 0.95, 1)), "cafe": ((1, 0.8, 0.55), (1, 0.62, 0.3)), "street": ((0.65, 0.7, 1), (1, 0.45, 0.5))}[PLACE]
    m, e = emission("장소", (1, 1, 1), 1.15); t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(TEX, f"place-{PLACE}.png"))
    m.node_tree.links.new(t.outputs[0], e.inputs[0])
    me = bpy.data.meshes.new("장소"); me.from_pydata([(-9.6, 0, -5.4), (9.6, 0, -5.4), (9.6, 0, 5.4), (-9.6, 0, 5.4)], [], [(0, 1, 2, 3)])
    me.uv_layers.new(); me.uv_layers[0].data.foreach_set("uv", (0, 0, 1, 0, 1, 1, 0, 1)); me.materials.append(m)
    screen = obj("장소", me); screen.location = (0, 14, 0)

# ---------------------------------------------------------------- 카메라와 움직임
cd = bpy.data.cameras.new("cam"); cam = obj("cam", cd); scene.camera = cam
cd.lens = 70; cd.dof.use_dof = True
def look(loc, tgt, focus=None, fstop=0.12):
    cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cd.dof.focus_distance = (Vector(focus or tgt) - Vector(loc)).length; cd.dof.aperture_fstop = fstop
def ease(t):
    t = min(1, max(0, t)); return 1 - (1 - t) ** 3
def smooth(t):
    t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def mixv(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def pose(o, loc, rot, s=1.0):
    o.location = loc; o.rotation_euler = Euler([math.radians(a) for a in rot]); o.scale = (s, s, s)
FAR = (0, 60, -60)

def animate(f):
    t = f / (LENGTH - 1); sec = f / 30
    pulse.outputs[0].default_value = 9; glow.outputs[0].default_value = 1.2
    if shot == 1:    # 소음 속의 클로즈업
        pose(L, (0, 0, 0), (0, -14, -24 + 10 * t)); pose(R, FAR, (0, 0, 0))
        look(mixv((-0.6, -12.6, 0.0), (-0.3, -10.2, 0.1), t), (0.35, 0, -0.45), (0, -0.3, -0.3), 0.09)
        glow.outputs[0].default_value = 0.5 + 0.5 * abs(math.sin(f * 1.9))
    elif shot == 2:  # 정적. 두 개가 가만히 떠 있다
        a = ease(t)
        pose(L, (-4.15 + 0.35 * (1 - a), 0, 0.9), (0, -12 + 3 * t, -20 - 6 * t))
        pose(R, (4.15 - 0.35 * (1 - a), 0, 0.9), (0, 12 - 3 * t, 20 + 6 * t))
        look((0, -24.5 + 0.5 * t, 0.2), (0, 0, 0.0), (-4, -0.4, 0.5), 0.2)
        glow.outputs[0].default_value = 0.4 + 2.2 * ease(sec / 0.6)
    elif shot == 3:  # 투명한 속을 훑는다
        pose(L, (1.25, 0, 0.75), (4, -16 + 5 * t, -34 + 22 * smooth(t))); pose(R, FAR, (0, 0, 0))
        look(mixv((0.2, -13.6, 1.0), (0.0, -12.0, 0.1), smooth(t)), mixv((-0.35, 0, 0.2), (-0.35, 0, -0.1), smooth(t)), (1.2, -0.35, 0), 0.12)
        pulse.outputs[0].default_value = 1.4 - 5.6 * smooth(((sec % 2.4 if LONG else sec) - 0.15) / 1.7); glow.outputs[0].default_value = 1.6
    elif shot == 4:  # 케이스가 열리고 떠오른다
        op = smooth((sec - 0.15) / 1.1) if LONG else smooth(sec / 0.75); up = smooth((sec - 0.8) / 1.7) if LONG else ease((sec - 0.45) / 1.3)
        lid.rotation_euler = (math.radians(-104 * op), 0, 0)
        for o, x, s in ((L, -WELL, 1), (R, WELL, -1)):
            pose(o, (x * (1 + 0.45 * up), 0, 0.35 + 2.65 * up + (0.09 * up * math.sin(sec * 1.8 + (0 if s > 0 else 1.3)) if LONG else 0)), (0, -s * 12 * up, -s * 24 * up), 0.62)
        look(mixv((-3.4, -28.5, 8.6), (-0.9, -29.5, 6.8), smooth(t)), mixv((0, 0, 0.3), (0, 0, 0.35), smooth(t)), (0, -1, 0.6), 0.3)
        glow.outputs[0].default_value = 1 + 1.5 * up
    elif PLACE:      # 장소마다 소음이 잔잔해진다
        pose(L, (0, 0, 0.75), (0, -12 + 3 * t, -26 + 10 * t)); pose(R, FAR, (0, 0, 0))
        look((-0.35 + 0.7 * t, -15.5, 0.2), (0.1, 0, -0.15), (0, -0.35, 0.6), 0.13)
        glow.outputs[0].default_value = 0.8 + 1.6 * smooth((sec - 0.5) / 0.5)
    elif shot == 7:  # 부품이 펼쳐졌다가 다시 합쳐진다
        pose(L, FAR, (0, 0, 0)); pose(R, FAR, (0, 0, 0))
        k = smooth((sec - 0.4) / 1.2) - smooth((sec - 3.7) / 0.9)
        for o, home, shift in parts: o.location = home + shift * k
        pose(X, (0.0, 0, 0.95), (0, -6, -58 + 10 * t))
        look((0.95, -26.0, 2.8), (0.65, 0, -0.75), (0, -0.5, 0.3), 0.35)
        pulse.outputs[0].default_value = 1.4 - 5.6 * smooth((sec - 1.8) / 1.6); glow.outputs[0].default_value = 1.6
    else:            # 마지막 장면. 왼쪽은 글자 자리
        lid.rotation_euler = (math.radians(-104), 0, 0)
        for o, x, s, ph in ((L, -WELL, 1, 0), (R, WELL, -1, 1.3)):
            pose(o, (x * 1.45, 0, 3.0 + 0.09 * math.sin(sec * 1.8 + ph)), (0, -s * (12 + 3 * t), -s * (24 + 8 * t)), 0.62)
        look(mixv((-6.4, -29.5, 6.4), (-5.2, -28.5, 6.0), ease(t)), (-3.7, 0, 0.95), (0, -1, 1.5), 0.3)
        glow.outputs[0].default_value = 2.2

# ---------------------------------------------------------------- 렌더
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"; prefs.get_devices()
for d in prefs.devices: d.use = d.type == "OPTIX"
print("장치:", [d.name for d in prefs.devices if d.use])
c = scene.cycles
c.device = "GPU"; c.samples = int(samples); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.01 if LONG else 0.02
c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
try: c.denoising_use_gpu = True
except Exception: pass
c.max_bounces = 16; c.transmission_bounces = 16; c.glossy_bounces = 6; c.diffuse_bounces = 3; c.sample_clamp_indirect = 6
c.caustics_reflective = c.caustics_refractive = False
r = scene.render
r.use_persistent_data = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, int(pct)
r.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.35 if BRIGHT else 0.5
# HELLO_BLEND를 주면 렌더 대신 움직임을 키프레임으로 담은 .blend를 저장한다 (Blender 창에서 재생용)
if os.environ.get("HELLO_BLEND"):
    scene.render.fps = 30; scene.frame_start, scene.frame_end = 0, LENGTH - 1
    for f in range(LENGTH):
        animate(f)
        for o in [L, R, cam] + ([lid] if lid else []):
            for path in ("location", "rotation_euler", "scale"): o.keyframe_insert(path, frame=f)
        cd.dof.keyframe_insert("focus_distance", frame=f)
        for n in (pulse, glow): n.outputs[0].keyframe_insert("default_value", frame=f)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.environ["HELLO_BLEND"])); sys.exit()
os.makedirs(out, exist_ok=True)
for f in range(f0, f1 + 1, step):
    animate(f); r.filepath = os.path.abspath(os.path.join(out, f"s{shot}_{f:03d}.png"))
    t = time.time(); bpy.ops.render.render(write_still=True)
    print(f"장면 {shot} 프레임 {f}: {time.time() - t:.1f}초", flush=True)
