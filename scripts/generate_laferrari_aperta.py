"""
High-detail 1:1 Sculpted Rosso Corsa Ferrari LaFerrari Aperta (Open-Top) GLB Generator.
Exports to ./godot_vit_campus/assets/models/laferrari_aperta.glb

Coordinate Convention (+Z forward, +Y up, +X left / driver side):
  Length: 4.70 m (z: -2.35 .. +2.35)
  Width:  1.99 m (x: -0.995 .. +0.995)
  Height: 1.12 m (y: 0.00 ground .. 1.12 roll hoop / windshield top)
  Wheelbase: 2.65 m (front axle z=+1.36, rear axle z=-1.29)
Separate hierarchy nodes:
  LaFerrariApertaRoot
    Body               (sculpted body, open cabin, seats, dash, buttresses, glass)
    Taillights         (circular glowing LED taillights for dynamic brake glow)
    SteeringWheel      (pivoted F1 flat-bottom steering wheel at left-hand driver)
    Wheel_FL / FR / RL / RR  (5-spoke star forged alloy rims, yellow caps, rotors, calipers)
    DriverSeatAnchor   (Empty marker node at left-hand driver seat)
    PassengerSeatAnchor(Empty marker node at right-hand passenger seat)
"""

import json
import math
import os
import struct
import numpy as np


OUT_GLB = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "godot_vit_campus",
    "assets",
    "models",
    "laferrari_aperta.glb",
)


# ---------------------------------------------------------------------------
# Mesh Builder & Smooth Normal Utilities
# ---------------------------------------------------------------------------
class MultiMatMesh:
    def __init__(self, name: str):
        self.name = name
        # mat_idx -> list of (positions (N,3), normals (N,3) or None, indices (M,))
        self.parts: dict[int, list[tuple[np.ndarray, np.ndarray | None, np.ndarray]]] = {}

    def add_tris(self, mat_idx: int, verts: np.ndarray, tris: np.ndarray, smooth: bool = True):
        verts = np.asarray(verts, dtype=np.float32)
        tris = np.asarray(tris, dtype=np.uint32).reshape(-1, 3)
        if len(verts) == 0 or len(tris) == 0:
            return
        if smooth:
            normals = compute_smooth_normals(verts, tris)
        else:
            # Flat shading: split vertices per triangle
            flat_v = verts[tris.reshape(-1)]
            v0, v1, v2 = flat_v[0::3], flat_v[1::3], flat_v[2::3]
            fn = np.cross(v1 - v0, v2 - v0)
            lens = np.linalg.norm(fn, axis=1, keepdims=True)
            fn = fn / np.maximum(lens, 1e-8)
            normals = np.repeat(fn, 3, axis=0).astype(np.float32)
            verts = flat_v.astype(np.float32)
            tris = np.arange(len(verts), dtype=np.uint32).reshape(-1, 3)
        self.parts.setdefault(mat_idx, []).append((verts, normals, tris.reshape(-1)))

    def add_grid(
        self,
        mat_idx: int,
        grid: np.ndarray,
        u_closed: bool = False,
        v_closed: bool = False,
        invert_winding: bool = False,
        smooth: bool = True,
    ):
        """grid shape: (nu, nv, 3). Builds clean quads/tris with optional closed wraps."""
        nu, nv, _ = grid.shape
        verts = grid.reshape(-1, 3)
        tris = []
        u_end = nu if u_closed else nu - 1
        v_end = nv if v_closed else nv - 1
        for i in range(u_end):
            inext = (i + 1) % nu
            for j in range(v_end):
                jnext = (j + 1) % nv
                i00 = i * nv + j
                i10 = inext * nv + j
                i11 = inext * nv + jnext
                i01 = i * nv + jnext
                if invert_winding:
                    tris.append((i00, i01, i11))
                    tris.append((i00, i11, i10))
                else:
                    tris.append((i00, i10, i11))
                    tris.append((i00, i11, i01))
        self.add_tris(mat_idx, verts, np.array(tris, dtype=np.uint32), smooth=smooth)

    def add_loft(
        self,
        mat_idx: int,
        rings: list[np.ndarray],
        closed_ring: bool = True,
        cap_start: bool = False,
        cap_end: bool = False,
        invert: bool = False,
        smooth: bool = True,
    ):
        grid = np.stack(rings, axis=0)  # (nu, nv, 3)
        self.add_grid(mat_idx, grid, u_closed=False, v_closed=closed_ring, invert_winding=invert, smooth=smooth)
        if cap_start and closed_ring:
            r0 = rings[0]
            center = np.mean(r0, axis=0, keepdims=True)
            verts = np.vstack([center, r0])
            nv = len(r0)
            tris = []
            for j in range(nv):
                jn = (j + 1) % nv
                if invert:
                    tris.append((0, 1 + j, 1 + jn))
                else:
                    tris.append((0, 1 + jn, 1 + j))
            self.add_tris(mat_idx, verts, np.array(tris, dtype=np.uint32), smooth=False)
        if cap_end and closed_ring:
            r1 = rings[-1]
            center = np.mean(r1, axis=0, keepdims=True)
            verts = np.vstack([center, r1])
            nv = len(r1)
            tris = []
            for j in range(nv):
                jn = (j + 1) % nv
                if invert:
                    tris.append((0, 1 + jn, 1 + j))
                else:
                    tris.append((0, 1 + j, 1 + jn))
            self.add_tris(mat_idx, verts, np.array(tris, dtype=np.uint32), smooth=False)

    def add_box(self, mat_idx: int, center: tuple, size: tuple, rot_euler=(0.0, 0.0, 0.0), bevel: float = 0.0):
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        if bevel > 0.0:
            b = min(bevel, hx * 0.45, hy * 0.45, hz * 0.45)
            # 3-ring chamfered box along Z
            ring_out = np.array([
                [-hx + b, -hy, 0], [hx - b, -hy, 0], [hx, -hy + b, 0], [hx, hy - b, 0],
                [hx - b, hy, 0], [-hx + b, hy, 0], [-hx, hy - b, 0], [-hx, -hy + b, 0]
            ], dtype=np.float32)
            ring_in = ring_out * np.array([(hx - b) / max(hx, 1e-4), (hy - b) / max(hy, 1e-4), 1.0], dtype=np.float32)
            r0 = ring_in.copy(); r0[:, 2] = -hz
            r1 = ring_out.copy(); r1[:, 2] = -hz + b
            r2 = ring_out.copy(); r2[:, 2] = hz - b
            r3 = ring_in.copy(); r3[:, 2] = hz
            rings = [r0, r1, r2, r3]
            grid = np.stack(rings, axis=0)
            grid = transform_pts(grid.reshape(-1, 3), center, rot_euler).reshape(grid.shape)
            # Build temporary mesh to collect transformed rings cleanly
            nv = 8
            verts = grid.reshape(-1, 3)
            c0 = transform_pts(np.array([[0, 0, -hz]], dtype=np.float32), center, rot_euler)
            c1 = transform_pts(np.array([[0, 0, hz]], dtype=np.float32), center, rot_euler)
            all_v = np.vstack([verts, c0, c1])
            tris = []
            for i in range(3):
                for j in range(nv):
                    jn = (j + 1) % nv
                    i00 = i * nv + j
                    i10 = (i + 1) * nv + j
                    i11 = (i + 1) * nv + jn
                    i01 = i * nv + jn
                    tris.append((i00, i11, i10))
                    tris.append((i00, i01, i11))
            ci0 = 4 * nv
            ci1 = 4 * nv + 1
            for j in range(nv):
                jn = (j + 1) % nv
                tris.append((ci0, j, jn))
                tris.append((ci1, 3 * nv + jn, 3 * nv + j))
            self.add_tris(mat_idx, all_v, np.array(tris, dtype=np.uint32), smooth=True)
            return

        verts = np.array([
            [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
            [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
        ], dtype=np.float32)
        tris = np.array([
            [0, 2, 1], [0, 3, 2],  # -Z
            [4, 5, 6], [4, 6, 7],  # +Z
            [0, 1, 5], [0, 5, 4],  # -Y
            [2, 3, 7], [2, 7, 6],  # +Y
            [0, 4, 7], [0, 7, 3],  # -X
            [1, 2, 6], [1, 6, 5],  # +X
        ], dtype=np.uint32)
        verts = transform_pts(verts, center, rot_euler)
        self.add_tris(mat_idx, verts, tris, smooth=False)

    def add_cylinder(
        self,
        mat_idx: int,
        r_top: float,
        r_bot: float,
        height: float,
        center: tuple,
        rot_euler=(0.0, 0.0, 0.0),
        segs: int = 24,
        cap_top: bool = True,
        cap_bot: bool = True,
    ):
        angs = np.linspace(0, 2 * np.pi, segs, endpoint=False)
        ca, sa = np.cos(angs), np.sin(angs)
        hy = height * 0.5
        r_b = np.stack([ca * r_bot, np.full(segs, -hy), sa * r_bot], axis=1).astype(np.float32)
        r_t = np.stack([ca * r_top, np.full(segs, hy), sa * r_top], axis=1).astype(np.float32)
        verts = np.vstack([r_b, r_t])
        verts = transform_pts(verts, center, rot_euler)
        tris = []
        for j in range(segs):
            jn = (j + 1) % segs
            tris.append((j, jn, segs + jn))
            tris.append((j, segs + jn, segs + j))
        self.add_tris(mat_idx, verts, np.array(tris, dtype=np.uint32), smooth=True)
        if cap_bot and r_bot > 1e-5:
            cb = transform_pts(np.array([[0, -hy, 0]], dtype=np.float32), center, rot_euler)
            vb = np.vstack([cb, verts[:segs]])
            t_b = [(0, 1 + (j + 1) % segs, 1 + j) for j in range(segs)]
            self.add_tris(mat_idx, vb, np.array(t_b, dtype=np.uint32), smooth=False)
        if cap_top and r_top > 1e-5:
            ct = transform_pts(np.array([[0, hy, 0]], dtype=np.float32), center, rot_euler)
            vt = np.vstack([ct, verts[segs:]])
            t_t = [(0, 1 + j, 1 + (j + 1) % segs) for j in range(segs)]
            self.add_tris(mat_idx, vt, np.array(t_t, dtype=np.uint32), smooth=False)

    def add_sphere(self, mat_idx: int, radius: float, center: tuple, scale=(1.0, 1.0, 1.0), rings: int = 10, segs: int = 16):
        phis = np.linspace(0.0, np.pi, rings)
        thetas = np.linspace(0.0, 2.0 * np.pi, segs, endpoint=False)
        grid = np.zeros((rings, segs, 3), dtype=np.float32)
        for i, ph in enumerate(phis):
            sp, cp = math.sin(ph), math.cos(ph)
            for j, th in enumerate(thetas):
                grid[i, j] = [
                    center[0] + radius * sp * math.cos(th) * scale[0],
                    center[1] + radius * cp * scale[1],
                    center[2] + radius * sp * math.sin(th) * scale[2],
                ]
        self.add_grid(mat_idx, grid, u_closed=False, v_closed=True, invert_winding=True, smooth=True)

    def add_torus(
        self,
        mat_idx: int,
        major_r: float,
        minor_r: float,
        center: tuple,
        rot_euler=(0.0, 0.0, 0.0),
        major_segs: int = 36,
        minor_segs: int = 14,
        arc_start: float = 0.0,
        arc_end: float = 2.0 * math.pi,
    ):
        u_closed = abs((arc_end - arc_start) - 2.0 * math.pi) < 1e-4
        us = np.linspace(arc_start, arc_end, major_segs, endpoint=not u_closed)
        vs = np.linspace(0, 2.0 * math.pi, minor_segs, endpoint=False)
        grid = np.zeros((len(us), minor_segs, 3), dtype=np.float32)
        for i, u in enumerate(us):
            cu, su = math.cos(u), math.sin(u)
            for j, v in enumerate(vs):
                cv, sv = math.cos(v), math.sin(v)
                r = major_r + minor_r * cv
                grid[i, j] = [r * cu, r * su, minor_r * sv]
        flat = transform_pts(grid.reshape(-1, 3), center, rot_euler).reshape(grid.shape)
        self.add_grid(mat_idx, flat, u_closed=u_closed, v_closed=True, invert_winding=False, smooth=True)


def compute_smooth_normals(verts: np.ndarray, tris: np.ndarray) -> np.ndarray:
    v0 = verts[tris[:, 0]]
    v1 = verts[tris[:, 1]]
    v2 = verts[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    acc = np.zeros_like(verts, dtype=np.float32)
    for k in range(3):
        np.add.at(acc, tris[:, k], fn)
    lens = np.linalg.norm(acc, axis=1, keepdims=True)
    return (acc / np.maximum(lens, 1e-8)).astype(np.float32)


def euler_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float32)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float32)
    return Ry @ Rx @ Rz


def transform_pts(pts: np.ndarray, offset: tuple, rot_euler=(0.0, 0.0, 0.0)) -> np.ndarray:
    if any(abs(a) > 1e-6 for a in rot_euler):
        R = euler_matrix(rot_euler[0], rot_euler[1], rot_euler[2])
        pts = pts @ R.T
    return (pts + np.array(offset, dtype=np.float32)).astype(np.float32)


def catmull_rom_chain(ctrl: list[tuple[float, ...]], samples_per_seg: int = 6) -> np.ndarray:
    pts = np.array(ctrl, dtype=np.float32)
    if len(pts) < 2:
        return pts
    padded = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for i in range(1, len(padded) - 2):
        p0, p1, p2, p3 = padded[i - 1], padded[i], padded[i + 1], padded[i + 2]
        n = samples_per_seg if i < len(padded) - 3 else samples_per_seg + 1
        for k in range(n):
            t = k / float(samples_per_seg)
            t2, t3 = t * t, t * t * t
            val = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(val)
    return np.array(out, dtype=np.float32)


# ---------------------------------------------------------------------------
# Material Table (16 materials matching exact Ferrari LaFerrari Aperta look)
# ---------------------------------------------------------------------------
MAT_ROSSO = 0
MAT_CARBON = 1
MAT_WINDSHIELD = 2
MAT_ENGINE_GLASS = 3
MAT_RUBBER = 4
MAT_ALLOY = 5
MAT_YELLOW = 6
MAT_ROTOR = 7
MAT_CALIPER = 8
MAT_DRL_WHITE = 9
MAT_HEADLIGHT_BOWL = 10
MAT_TAILLIGHT_RED = 11
MAT_CHROME = 12
MAT_INTERIOR_DARK = 13
MAT_PIPING_RED = 14
MAT_DASH_GLOW = 15


def build_materials() -> list[dict]:
    def clearcoat(fac: float, rough: float) -> dict:
        return {"KHR_materials_clearcoat": {"clearcoatFactor": fac, "clearcoatRoughnessFactor": rough}}

    return [
        {
            "name": "RossoCorsaRed",
            "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.04, 0.05, 1.0], "metallicFactor": 0.25, "roughnessFactor": 0.14},
            "extensions": clearcoat(1.0, 0.05),
        },
        {
            "name": "CarbonFiberBlack",
            "pbrMetallicRoughness": {"baseColorFactor": [0.06, 0.06, 0.07, 1.0], "metallicFactor": 0.18, "roughnessFactor": 0.28},
            "extensions": clearcoat(0.7, 0.12),
        },
        {
            "name": "WindshieldGlass",
            "pbrMetallicRoughness": {"baseColorFactor": [0.16, 0.38, 0.58, 0.24], "metallicFactor": 0.15, "roughnessFactor": 0.04},
            "alphaMode": "BLEND",
            "doubleSided": True,
        },
        {
            "name": "EngineCoverGlass",
            "pbrMetallicRoughness": {"baseColorFactor": [0.08, 0.10, 0.14, 0.44], "metallicFactor": 0.20, "roughnessFactor": 0.08},
            "alphaMode": "BLEND",
            "doubleSided": True,
        },
        {
            "name": "PirelliRubber",
            "pbrMetallicRoughness": {"baseColorFactor": [0.045, 0.045, 0.05, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.85},
        },
        {
            "name": "ForgedStarAlloy",
            "pbrMetallicRoughness": {"baseColorFactor": [0.76, 0.78, 0.80, 1.0], "metallicFactor": 0.90, "roughnessFactor": 0.20},
        },
        {
            "name": "ScuderiaYellow",
            "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.78, 0.05, 1.0], "metallicFactor": 0.15, "roughnessFactor": 0.22},
            "extensions": clearcoat(0.8, 0.08),
        },
        {
            "name": "BrakeRotorSteel",
            "pbrMetallicRoughness": {"baseColorFactor": [0.54, 0.56, 0.60, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.28},
        },
        {
            "name": "BrakeCaliperDark",
            "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.10, 0.12, 1.0], "metallicFactor": 0.45, "roughnessFactor": 0.35},
        },
        {
            "name": "HeadlightDRLWhite",
            "pbrMetallicRoughness": {"baseColorFactor": [0.98, 0.99, 1.0, 1.0], "metallicFactor": 0.1, "roughnessFactor": 0.12},
            "emissiveFactor": [1.0, 1.0, 1.0],
            "extensions": {"KHR_materials_emissive_strength": {"emissiveStrength": 2.4}},
        },
        {
            "name": "HeadlightSmoked",
            "pbrMetallicRoughness": {"baseColorFactor": [0.05, 0.05, 0.07, 1.0], "metallicFactor": 0.65, "roughnessFactor": 0.16},
        },
        {
            "name": "TaillightRedLED",
            "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.05, 0.05, 1.0], "metallicFactor": 0.1, "roughnessFactor": 0.18},
            "emissiveFactor": [1.0, 0.08, 0.05],
            "extensions": {"KHR_materials_emissive_strength": {"emissiveStrength": 1.4}},
        },
        {
            "name": "ExhaustChrome",
            "pbrMetallicRoughness": {"baseColorFactor": [0.86, 0.88, 0.90, 1.0], "metallicFactor": 0.96, "roughnessFactor": 0.12},
        },
        {
            "name": "InteriorAlcantara",
            "pbrMetallicRoughness": {"baseColorFactor": [0.09, 0.09, 0.10, 1.0], "metallicFactor": 0.04, "roughnessFactor": 0.72},
        },
        {
            "name": "SeatContrastPiping",
            "pbrMetallicRoughness": {"baseColorFactor": [0.80, 0.14, 0.08, 1.0], "metallicFactor": 0.05, "roughnessFactor": 0.48},
        },
        {
            "name": "DigitalClusterGlow",
            "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.78, 0.96, 1.0], "metallicFactor": 0.1, "roughnessFactor": 0.25},
            "emissiveFactor": [0.15, 0.78, 0.98],
            "extensions": {"KHR_materials_emissive_strength": {"emissiveStrength": 1.6}},
        },
    ]


# ---------------------------------------------------------------------------
# Car Surface Sculpting (Matches LaFerrari Aperta 1:1 Reference)
# ---------------------------------------------------------------------------
def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / max(edge1 - edge0, 1e-6)))
    return t * t * (3.0 - 2.0 * t)


def build_body_mesh() -> MultiMatMesh:
    m = MultiMatMesh("Body")

    # 1. Carbon Undertray + Splitter + Cabin Tub + Rear Diffuser
    # Front carbon splitter lip (swept nose contour)
    splitter_pts = catmull_rom_chain([
        (-0.92, 0.115, 1.65),
        (-0.95, 0.115, 2.00),
        (-0.74, 0.110, 2.26),
        (0.0, 0.108, 2.35),
        (0.74, 0.110, 2.26),
        (0.95, 0.115, 2.00),
        (0.92, 0.115, 1.65),
    ], 4)
    # Extrude horizontal blade inward and upward cleanly
    sp_rings = []
    for dy, dz in [(0.0, 0.0), (0.025, 0.0), (0.028, -0.22), (0.0, -0.22)]:
        ring = splitter_pts.copy()
        ring[:, 1] += dy
        ring[:, 2] += dz
        ring[:, 0] *= 0.88 if dz < -0.1 else 1.0
        sp_rings.append(ring)
    m.add_loft(MAT_CARBON, sp_rings, closed_ring=False, invert=True, smooth=True)

    # Underbody floor slab (front axle back to rear diffuser, recessed at cabin footwell)
    # Left & Right structural carbon rocker skirts
    for sx in (-1.0, 1.0):
        m.add_box(MAT_CARBON, (sx * 0.90, 0.15, 0.02), (0.18, 0.07, 2.24), bevel=0.015)
        # Small vertical aero fin behind front wheel arch
        m.add_box(MAT_CARBON, (sx * 0.95, 0.25, 0.84), (0.04, 0.18, 0.14), rot_euler=(0.15, 0.0, 0.0), bevel=0.008)

    # Recessed cabin floor pan (y=0.14m top surface so driver shoes stay well inside)
    m.add_box(MAT_CARBON, (0.0, 0.125, 0.18), (1.64, 0.03, 1.56))
    # Rear floor & engine bay undertray
    m.add_box(MAT_CARBON, (0.0, 0.135, -1.45), (1.76, 0.04, 1.72))
    # Front undertray (excluding wheel wells)
    m.add_box(MAT_CARBON, (0.0, 0.14, 1.48), (1.06, 0.04, 1.38))

    # Front bulkhead + F1 central nose pylon + black air intake mouth cavity
    m.add_box(MAT_CARBON, (0.0, 0.29, 1.98), (1.42, 0.30, 0.22))
    m.add_box(MAT_CARBON, (0.0, 0.24, 2.21), (0.20, 0.22, 0.24), bevel=0.02)
    # Floating Rosso Corsa front F1 nose wing spanning across nose tip
    nose_wing = catmull_rom_chain([
        (-0.92, 0.24, 1.95),
        (-0.70, 0.21, 2.22),
        (0.0, 0.195, 2.34),
        (0.70, 0.21, 2.22),
        (0.92, 0.24, 1.95),
    ], 5)
    nw_rings = []
    for k in range(8):
        ang = (k / 8.0) * 2.0 * math.pi
        dy = math.sin(ang) * 0.028
        dz = (math.cos(ang) - 1.0) * 0.09
        r = nose_wing.copy()
        r[:, 1] += dy
        r[:, 2] += dz
        nw_rings.append(r)
    m.add_grid(MAT_ROSSO, np.stack(nw_rings, axis=0), u_closed=True, v_closed=False, invert_winding=True, smooth=True)

    # 2. Sculpted Front Hood + Muscular Arched Fender Humps + Deep S-Duct Aero Vent
    # Parametric grid: z in [0.76 .. 2.26] (36 samples), x in [-0.98 .. +0.98] (35 samples)
    zs = np.linspace(0.76, 2.26, 36)
    xs_norm = np.linspace(-1.0, 1.0, 35)
    hood_grid = np.zeros((len(zs), len(xs_norm), 3), dtype=np.float32)

    for iz, z in enumerate(zs):
        tz = (z - 0.76) / (2.26 - 0.76)  # 0 at cowl, 1 at nose tip
        # Half-width narrows gracefully toward the front bumper
        half_w = 0.965 - 0.10 * (tz ** 1.7)
        if z > 1.75:
            half_w -= 0.14 * ((z - 1.75) / 0.51) ** 2
        for ix, xn in enumerate(xs_norm):
            x = xn * half_w
            ax = abs(x)
            # Base wedge hood slope dropping from 0.70m at cowl to 0.32m at nose
            y = 0.70 - 0.36 * (tz ** 1.15)
            # Muscular arched front fender humps centered over front axle z=1.36, x=+-0.72
            fender_z = math.exp(-((z - 1.36) / 0.44) ** 2)
            fender_x = math.exp(-((ax - 0.72) / 0.22) ** 2)
            y += 0.165 * fender_z * fender_x
            # Outer fender roll-down along side edge & wheel arch lip
            outer_t = max(0.0, (ax / max(half_w, 0.1)) - 0.72) / 0.28
            y -= 0.18 * (outer_t ** 1.8)
            # Wheel-well arch clearance near x=+-0.84, z=1.36 (prevent hood skin cutting into front tire)
            dist_w = math.hypot(z - 1.36, max(0.0, y - 0.355))
            if ax > 0.64 and dist_w < 0.415 and z > 0.94 and z < 1.78:
                arch_y = 0.355 + math.sqrt(max(0.0, 0.415 ** 2 - (z - 1.36) ** 2))
                y = max(y, arch_y)
            # Deeply recessed central hood S-duct / aero vent (|x| < 0.33, z in 1.28..2.06)
            s_z = _smoothstep(1.20, 1.44, z) * (1.0 - _smoothstep(1.94, 2.15, z))
            s_x = 1.0 - _smoothstep(0.16, 0.36, ax)
            y -= 0.165 * s_z * s_x
            hood_grid[iz, ix] = [x, y, z]

    m.add_grid(MAT_ROSSO, hood_grid, u_closed=False, v_closed=False, invert_winding=False, smooth=True)

    # Under-hood S-duct dark carbon vent grille & splitter bridge
    m.add_box(MAT_CARBON, (0.0, 0.42, 1.66), (0.50, 0.04, 0.48), rot_euler=(-0.18, 0.0, 0.0))
    m.add_box(MAT_ROSSO, (0.0, 0.43, 1.98), (0.48, 0.045, 0.18), rot_euler=(-0.22, 0.0, 0.0), bevel=0.015)

    # Front nose bumper fascia wrap closing the gap cleanly between hood tip & splitter mouth
    bumper_top = hood_grid[-1].copy()
    bumper_mid = bumper_top.copy()
    bumper_mid[:, 1] -= 0.09
    bumper_mid[:, 2] += 0.04
    bumper_bot = bumper_top.copy()
    bumper_bot[:, 1] = 0.25
    bumper_bot[:, 2] += 0.01
    m.add_grid(MAT_ROSSO, np.stack([bumper_top, bumper_mid, bumper_bot], axis=0), u_closed=False, v_closed=False, invert_winding=False, smooth=True)

    # 3. Sculpted Side Fenders, Doors, Deep Triangular Black Side Air Intakes & Rear Haunches
    # Front quarter panel skirts behind & ahead of front wheel well + Door beltline + Rear haunch arch
    for sx in (-1.0, 1.0):
        inv = sx > 0.0  # preserve outward normals cleanly when mirroring X
        # Door & Rear Quarter Skin above rocker skirt (z from +0.92 back to -2.25)
        # Sculpted in 2 zones: outer red skin curving around the massive triangular black intake cavity!
        dzs = np.linspace(-2.22, 0.92, 38)
        dvs = np.linspace(0.0, 1.0, 14)  # 0 = lower rocker (y=0.16), 1 = upper beltline/haunch crest
        side_grid = np.zeros((len(dzs), len(dvs), 3), dtype=np.float32)

        for iz, z in enumerate(dzs):
            for iv, vf in enumerate(dvs):
                # Beltline height curve: rises gently from 0.72m at door front to 0.92m over rear haunch, drops to 0.78m at tail
                if z > -0.35:
                    t_door = (0.92 - z) / (0.92 - (-0.35))
                    y_top = 0.73 + 0.07 * math.sin(t_door * math.pi * 0.6)
                elif z > -1.35:
                    t_h = (-0.35 - z) / 1.0
                    y_top = 0.79 + 0.15 * math.sin(t_h * math.pi * 0.65)
                else:
                    t_t = (-1.35 - z) / (2.22 - 1.35)
                    y_top = 0.92 - 0.15 * (t_t ** 1.3)

                y_bot = 0.16 if z > -1.80 else 0.16 + 0.14 * ((-1.80 - z) / 0.42)
                y = y_bot + (y_top - y_bot) * vf

                # Door waist pinches inward (0.86m) ahead of wide 0.995m flared rear quarter haunch!
                waist_x = 0.945 - 0.085 * math.exp(-((z - 0.12) / 0.55) ** 2)
                rear_flare = 0.055 * math.exp(-((z - (-1.22)) / 0.52) ** 2)
                x_mag = waist_x + rear_flare
                # Tuck top shoulder gracefully inward toward cockpit & buttress
                x_mag -= 0.095 * (vf ** 2.2)

                # Carve deep triangular side air intake scoop at z in [-1.05 .. -0.30], y in [0.30 .. 0.76]
                scoop_z = _smoothstep(-0.30, -0.58, z) * (1.0 - _smoothstep(-0.96, -1.12, z))
                scoop_y = _smoothstep(0.28, 0.44, y) * (1.0 - _smoothstep(0.68, 0.80, y))
                x_mag -= 0.21 * scoop_z * scoop_y

                # Rear wheel arch cutout around z = -1.29, radius 0.415m
                if z > -1.72 and z < -0.86:
                    dz_w = z - (-1.29)
                    arch_h = 0.355 + math.sqrt(max(0.0, 0.415 ** 2 - dz_w * dz_w))
                    if y < arch_h:
                        y = arch_h
                side_grid[iz, iv] = [sx * x_mag, y, z]

        m.add_grid(MAT_ROSSO, side_grid, u_closed=False, v_closed=False, invert_winding=inv, smooth=True)

        # Gloss-black triangular side air intake backing cavity & diagonal aero blade
        tri_cav = np.array([
            [sx * 0.70, 0.30, -0.34],
            [sx * 0.68, 0.72, -0.84],
            [sx * 0.69, 0.32, -0.96],
        ], dtype=np.float32)
        if sx > 0:
            m.add_tris(MAT_CARBON, tri_cav, np.array([[0, 1, 2]], dtype=np.uint32), smooth=False)
        else:
            m.add_tris(MAT_CARBON, tri_cav, np.array([[0, 2, 1]], dtype=np.uint32), smooth=False)
        m.add_box(MAT_CARBON, (sx * 0.77, 0.48, -0.68), (0.14, 0.36, 0.56), rot_euler=(0.0, sx * -0.18, 0.0), bevel=0.015)

        # Front & Rear Dark Carbon Inner Wheel Arch Liners (so wheels never see hollow air behind them)
        for axle_z, rad in [(1.36, 0.41), (-1.29, 0.41)]:
            angs = np.linspace(-0.25, math.pi + 0.25, 16)
            liner_rings = []
            for rx_off in (sx * 0.63, sx * 0.91):
                ring = np.array([
                    [rx_off, 0.355 + math.sin(a) * rad, axle_z + math.cos(a) * rad] for a in angs
                ], dtype=np.float32)
                liner_rings.append(ring)
            m.add_grid(MAT_CARBON, np.stack(liner_rings, axis=0), u_closed=False, v_closed=False, invert_winding=(sx < 0), smooth=True)

        # Signature small Yellow Triangular Scuderia Shield Emblem on front fenders
        m.add_box(MAT_YELLOW, (sx * 0.945, 0.615, 0.89), (0.016, 0.085, 0.068), rot_euler=(0.0, 0.0, sx * -0.18), bevel=0.006)
        m.add_box(MAT_CARBON, (sx * 0.952, 0.635, 0.89), (0.008, 0.025, 0.035), rot_euler=(0.0, 0.0, sx * -0.18))

        # Long Stalk-Mounted Carbon Side Wing Mirrors (matches LaFerrari Aperta iconic stalks)
        m.add_cylinder(MAT_CARBON, 0.014, 0.018, 0.26, (sx * 0.94, 0.79, 0.53), rot_euler=(0.24, sx * 0.32, sx * -1.08), segs=10)
        m.add_sphere(MAT_CARBON, 0.085, (sx * 1.055, 0.855, 0.46), scale=(1.15, 0.72, 0.85), rings=8, segs=14)

    # 4. Swept-Back Razor LED Headlights hugging inner crest of front fenders
    for sx in (-1.0, 1.0):
        hl_curve = catmull_rom_chain([
            (sx * 0.62, 0.50, 1.96),
            (sx * 0.66, 0.62, 1.72),
            (sx * 0.68, 0.72, 1.44),
            (sx * 0.65, 0.74, 1.18),
        ], 4)
        # Smoked dark housing bed under fender crest
        for idx in range(len(hl_curve) - 1):
            p = hl_curve[idx]
            m.add_box(MAT_HEADLIGHT_BOWL, (p[0], p[1] - 0.01, p[2]), (0.13, 0.04, 0.09), rot_euler=(0.24, sx * -0.08, sx * 0.22), bevel=0.01)
            if idx % 2 == 0:
                m.add_sphere(MAT_DRL_WHITE, 0.019, (p[0] - sx * 0.01, p[1] + 0.012, p[2]), scale=(1.1, 0.65, 1.5), rings=6, segs=8)
        # Lower main HID projector orb
        m.add_sphere(MAT_DRL_WHITE, 0.038, (sx * 0.63, 0.54, 1.88), scale=(0.9, 0.8, 1.2), rings=8, segs=12)

    # 5. Open-Top Panoramic Wraparound Windshield, Carbon Header & Single Wiper Blade
    # Windshield lower cowl curve (y=0.69..0.72, z=0.45..0.92) -> upper header curve (y=1.10..1.12, z=0.08..0.44)
    ts_w = np.linspace(-1.0, 1.0, 24)
    ws_bot = np.zeros((len(ts_w), 3), dtype=np.float32)
    ws_top = np.zeros((len(ts_w), 3), dtype=np.float32)
    for i, t in enumerate(ts_w):
        ang = t * 1.12
        bx = math.sin(ang) * 0.83
        bz = 0.90 - 0.44 * (1.0 - math.cos(ang))
        by = 0.70 - 0.02 * (t * t)
        tx = math.sin(ang) * 0.72
        tz = 0.34 - 0.34 * (1.0 - math.cos(ang))
        ty = 1.115 - 0.025 * (t * t)
        ws_bot[i] = [bx, by, bz]
        ws_top[i] = [tx, ty, tz]

    m.add_grid(MAT_WINDSHIELD, np.stack([ws_bot, ws_top], axis=0), u_closed=False, v_closed=False, invert_winding=True, smooth=True)

    # Sleek Black Carbon A-pillar & Top Windshield Frame Surround + Bottom Cowl Apron
    m.add_box(MAT_CARBON, (0.0, 0.71, 0.82), (1.42, 0.055, 0.24), rot_euler=(-0.15, 0.0, 0.0), bevel=0.015)
    # Single Wiper Blade resting cleanly on lower windshield
    m.add_box(MAT_CARBON, (0.14, 0.725, 0.86), (0.68, 0.016, 0.022), rot_euler=(0.08, 0.14, -0.05))
    for i in range(len(ts_w) - 1):
        # Upper frame tube
        p0, p1 = ws_top[i], ws_top[i + 1]
        mid = (p0 + p1) * 0.5
        seg_len = float(np.linalg.norm(p1 - p0)) + 0.02
        yaw = math.atan2(p1[0] - p0[0], p1[2] - p0[2])
        m.add_box(MAT_CARBON, tuple(mid), (0.045, 0.045, seg_len), rot_euler=(0.0, yaw, 0.0), bevel=0.012)
    # Left & Right A-Pillars
    for end_idx in (0, -1):
        pb, pt = ws_bot[end_idx], ws_top[end_idx]
        mid = (pb + pt) * 0.5
        d = pt - pb
        slen = float(np.linalg.norm(d)) + 0.03
        # Orientation along pillar vector
        ax_pitch = math.atan2(d[2], d[1])
        ax_roll = -math.atan2(d[0], math.hypot(d[1], d[2]))
        m.add_cylinder(MAT_CARBON, 0.032, 0.040, slen, tuple(mid), rot_euler=(ax_pitch, 0.0, ax_roll), segs=10)

    # 6. Rear Aperta Roll-Hoop Arch & Twin Sculpted Red Flying Buttresses
    # Black structural carbon roll hoop behind cockpit headrests peaking at y=1.12m
    m.add_torus(MAT_CARBON, 0.68, 0.042, (0.0, 0.72, -0.34), rot_euler=(0.14, 0.0, 0.0), major_segs=26, minor_segs=10, arc_start=0.22, arc_end=math.pi - 0.22)
    # Twin Rosso Corsa aerodynamic flying buttresses flowing from behind seats (-0.36) onto rear deck (-1.65)
    for sx in (-1.0, 1.0):
        buttress_ctrl = [
            (sx * 0.44, 0.96, -0.34),
            (sx * 0.46, 0.92, -0.78),
            (sx * 0.44, 0.84, -1.25),
            (sx * 0.42, 0.78, -1.68),
        ]
        b_pts = catmull_rom_chain(buttress_ctrl, 4)
        b_rings = []
        for idx, bp in enumerate(b_pts):
            t = idx / max(len(b_pts) - 1, 1)
            w = 0.13 * (1.0 - 0.35 * t)
            h = 0.095 * (1.0 - 0.45 * t)
            ring = np.array([
                [bp[0] - w, bp[1] - h, bp[2]],
                [bp[0] + w, bp[1] - h, bp[2]],
                [bp[0] + w * 0.72, bp[1] + h * 0.55, bp[2]],
                [bp[0] - w * 0.72, bp[1] + h * 0.55, bp[2]],
            ], dtype=np.float32)
            b_rings.append(ring)
        m.add_loft(MAT_ROSSO, b_rings, closed_ring=True, cap_start=True, cap_end=True, invert=False, smooth=True)

    # 7. Rear Engine Deck, Louvered V12 Glass Cover, Wide Tail, Diffuser & Quad Exhausts
    # Painted red deck bridge across tail & between engine bay and cockpit
    m.add_box(MAT_ROSSO, (0.0, 0.77, -1.96), (1.66, 0.14, 0.52), rot_euler=(0.08, 0.0, 0.0), bevel=0.045)
    m.add_box(MAT_ROSSO, (0.0, 0.86, -0.44), (0.86, 0.12, 0.24), bevel=0.03)
    # V12 engine manifold details subtly visible under glass louver cover
    m.add_box(MAT_ROSSO, (-0.12, 0.62, -1.16), (0.14, 0.12, 0.72), bevel=0.015)
    m.add_box(MAT_ROSSO, (0.12, 0.62, -1.16), (0.14, 0.12, 0.72), bevel=0.015)
    m.add_box(MAT_CHROME, (0.0, 0.66, -1.16), (0.10, 0.08, 0.68), bevel=0.01)
    # Smoked transparent rear engine cover + 5 louvers
    m.add_box(MAT_ENGINE_GLASS, (0.0, 0.78, -1.14), (0.64, 0.03, 1.10), rot_euler=(0.11, 0.0, 0.0))
    for lz in np.linspace(-0.78, -1.48, 5):
        ly = 0.81 - ((-0.78 - lz) * 0.11)
        m.add_box(MAT_CARBON, (0.0, ly, float(lz)), (0.60, 0.024, 0.045), rot_euler=(0.35, 0.0, 0.0))

    # Rear Carbon Honeycomb Grille Panel + Taillight Recesses
    m.add_box(MAT_CARBON, (0.0, 0.58, -2.23), (1.76, 0.36, 0.14), bevel=0.02)
    # Rear spoiler lip edge (Rosso Corsa)
    m.add_box(MAT_ROSSO, (0.0, 0.76, -2.26), (1.62, 0.06, 0.12), rot_euler=(-0.18, 0.0, 0.0), bevel=0.02)
    # Carbon Rear Diffuser + 5 vertical aero fins
    m.add_box(MAT_CARBON, (0.0, 0.20, -2.14), (1.64, 0.12, 0.44), rot_euler=(0.14, 0.0, 0.0))
    for fx in [-0.62, -0.32, 0.0, 0.32, 0.62]:
        m.add_box(MAT_CARBON, (fx, 0.21, -2.16), (0.024, 0.22, 0.46), rot_euler=(0.16, 0.0, 0.0), bevel=0.005)
    # Quad Chrome Exhaust Tips
    for ex in [-0.66, -0.53, 0.53, 0.66]:
        m.add_cylinder(MAT_CHROME, 0.052, 0.052, 0.18, (ex, 0.31, -2.28), rot_euler=(math.pi * 0.5, 0.0, 0.0), segs=16, cap_top=True, cap_bot=True)
        m.add_cylinder(MAT_CARBON, 0.040, 0.040, 0.06, (ex, 0.31, -2.345), rot_euler=(math.pi * 0.5, 0.0, 0.0), segs=14)

    # 8. Detailed Open-Top Cockpit Interior (Seats, Center Spine, Contoured Dashboard, Cluster)
    # Center tunnel spine between seats
    m.add_box(MAT_CARBON, (0.0, 0.33, 0.12), (0.24, 0.26, 1.32), bevel=0.025)
    m.add_box(MAT_ROSSO, (0.0, 0.465, 0.22), (0.06, 0.02, 0.32), bevel=0.005)  # F1 shift bridge
    # Low sculpted Alcantara dashboard & binnacle hood over driver display
    m.add_box(MAT_INTERIOR_DARK, (0.0, 0.58, 0.66), (1.52, 0.22, 0.44), rot_euler=(0.12, 0.0, 0.0), bevel=0.04)
    m.add_box(MAT_CARBON, (0.36, 0.69, 0.60), (0.36, 0.12, 0.28), bevel=0.03)
    m.add_box(MAT_DASH_GLOW, (0.36, 0.66, 0.48), (0.26, 0.085, 0.025), rot_euler=(-0.22, 0.0, 0.0))
    # Inner door cards
    for sx in (-1.0, 1.0):
        m.add_box(MAT_INTERIOR_DARK, (sx * 0.80, 0.44, 0.20), (0.08, 0.44, 1.06), bevel=0.02)

    # Two Contoured Racing Bucket Seats (Left x=+0.36 Driver, Right x=-0.36 Passenger)
    for sx in (1.0, -1.0):
        cx = sx * 0.36
        # Lower seat pan cushion (nested cleanly inside floorpan y=0.22m)
        m.add_box(MAT_INTERIOR_DARK, (cx, 0.21, 0.14), (0.44, 0.11, 0.48), rot_euler=(-0.10, 0.0, 0.0), bevel=0.03)
        # Side thigh bolsters
        m.add_box(MAT_INTERIOR_DARK, (cx - 0.20, 0.28, 0.14), (0.08, 0.16, 0.46), bevel=0.02)
        m.add_box(MAT_INTERIOR_DARK, (cx + 0.20, 0.28, 0.14), (0.08, 0.16, 0.46), bevel=0.02)
        # Reclined racing backrest (-18 deg recline)
        m.add_box(MAT_INTERIOR_DARK, (cx, 0.52, -0.14), (0.42, 0.56, 0.12), rot_euler=(-0.32, 0.0, 0.0), bevel=0.035)
        # Shoulder side bolsters & Rosso piping accents
        m.add_box(MAT_PIPING_RED, (cx - 0.19, 0.54, -0.11), (0.055, 0.50, 0.10), rot_euler=(-0.32, 0.0, 0.0), bevel=0.015)
        m.add_box(MAT_PIPING_RED, (cx + 0.19, 0.54, -0.11), (0.055, 0.50, 0.10), rot_euler=(-0.32, 0.0, 0.0), bevel=0.015)
        # Carbon seatback shell & sculpted headrest visible cleanly above beltline (y=0.84..0.98)
        m.add_box(MAT_CARBON, (cx, 0.53, -0.19), (0.44, 0.56, 0.04), rot_euler=(-0.32, 0.0, 0.0), bevel=0.02)
        m.add_sphere(MAT_INTERIOR_DARK, 0.125, (cx, 0.855, -0.255), scale=(1.05, 1.15, 0.68), rings=10, segs=16)
        m.add_box(MAT_PIPING_RED, (cx, 0.86, -0.21), (0.08, 0.14, 0.03), rot_euler=(-0.20, 0.0, 0.0), bevel=0.008)

    return m


def build_taillights_mesh() -> MultiMatMesh:
    m = MultiMatMesh("Taillights")
    for sx in (-1.0, 1.0):
        # Iconic circular Ferrari glowing LED taillight rings + inner bezel
        m.add_torus(MAT_TAILLIGHT_RED, 0.085, 0.024, (sx * 0.66, 0.68, -2.26), rot_euler=(0.0, 0.0, 0.0), major_segs=28, minor_segs=10)
        m.add_sphere(MAT_TAILLIGHT_RED, 0.050, (sx * 0.66, 0.68, -2.255), scale=(1.0, 1.0, 0.45), rings=8, segs=16)
        m.add_torus(MAT_CARBON, 0.110, 0.014, (sx * 0.66, 0.68, -2.255), rot_euler=(0.0, 0.0, 0.0), major_segs=28, minor_segs=8)
    return m


def build_steering_wheel_mesh() -> MultiMatMesh:
    """Centered around (0,0,0) facing -Z toward driver, tilted up slightly in parent pivot."""
    m = MultiMatMesh("SteeringWheel")
    # F1-style sculpted circular/flat-bottom rim (radius 0.165m)
    m.add_torus(MAT_CARBON, 0.160, 0.019, (0.0, 0.0, 0.0), rot_euler=(0.0, 0.0, 0.0), major_segs=28, minor_segs=10, arc_start=-0.35, arc_end=math.pi + 0.35)
    m.add_box(MAT_CARBON, (0.0, -0.145, 0.0), (0.24, 0.036, 0.038), bevel=0.012)  # flat bottom bar
    # Red 12 o'clock center ring marker
    m.add_box(MAT_PIPING_RED, (0.0, 0.160, 0.0), (0.024, 0.040, 0.042), bevel=0.006)
    # Center spokes & Alcantara horn hub
    m.add_box(MAT_CARBON, (0.0, 0.0, 0.0), (0.28, 0.048, 0.024), bevel=0.008)
    m.add_box(MAT_CARBON, (0.0, -0.065, 0.0), (0.056, 0.14, 0.024), bevel=0.008)
    m.add_sphere(MAT_INTERIOR_DARK, 0.056, (0.0, 0.0, -0.008), scale=(1.05, 1.05, 0.48), rings=8, segs=14)
    m.add_box(MAT_YELLOW, (0.0, 0.0, -0.035), (0.026, 0.032, 0.008), bevel=0.002)
    # Paddle shifters behind wheel
    for sx in (-1.0, 1.0):
        m.add_box(MAT_ALLOY, (sx * 0.11, 0.02, 0.045), (0.035, 0.11, 0.010), rot_euler=(0.0, 0.0, sx * -0.18), bevel=0.003)
    return m


def build_wheel_mesh(name: str, is_left: bool, is_rear: bool) -> MultiMatMesh:
    """Builds 5-spoke forged star wheel centered at (0,0,0) with radius 0.355m."""
    m = MultiMatMesh(name)
    r_outer = 0.355
    r_rim = 0.258
    width = 0.32 if is_rear else 0.255
    side = 1.0 if is_left else -1.0

    # Profiled rounded tire tread + sidewalls (revolved ring around X axis!)
    hw = width * 0.5
    prof = [
        (r_rim - 0.01, -hw * 0.86),
        (r_rim + 0.045, -hw),
        (r_outer - 0.015, -hw * 0.96),
        (r_outer, -hw * 0.72),
        (r_outer, hw * 0.72),
        (r_outer - 0.015, hw * 0.96),
        (r_rim + 0.045, hw),
        (r_rim - 0.01, hw * 0.86),
    ]
    angs = np.linspace(0.0, 2.0 * np.pi, 32, endpoint=False)
    grid = np.zeros((len(prof), len(angs), 3), dtype=np.float32)
    for i, (rad, xoff) in enumerate(prof):
        for j, a in enumerate(angs):
            grid[i, j] = [xoff, math.cos(a) * rad, math.sin(a) * rad]
    m.add_grid(MAT_RUBBER, grid, u_closed=False, v_closed=True, invert_winding=True, smooth=True)

    # Outer forged alloy rim lip & inner barrel
    m.add_cylinder(MAT_ALLOY, r_rim, r_rim, width * 0.88, (0.0, 0.0, 0.0), rot_euler=(0.0, 0.0, math.pi * 0.5), segs=28, cap_top=False, cap_bot=False)
    m.add_cylinder(MAT_CARBON, r_rim * 0.92, r_rim * 0.92, width * 0.82, (0.0, 0.0, 0.0), rot_euler=(0.0, 0.0, math.pi * 0.5), segs=24, cap_top=False, cap_bot=False)

    # Cross-drilled metallic brake rotor & dark performance caliper behind spokes
    rotor_x = side * (hw * 0.14)
    m.add_cylinder(MAT_ROTOR, r_rim * 0.76, r_rim * 0.76, 0.028, (rotor_x, 0.0, 0.0), rot_euler=(0.0, 0.0, math.pi * 0.5), segs=24)
    cal_ang = 0.55 if not is_rear else -2.55
    m.add_box(
        MAT_CALIPER,
        (rotor_x, math.sin(cal_ang) * r_rim * 0.56, math.cos(cal_ang) * r_rim * 0.56),
        (0.075, 0.16, 0.10),
        rot_euler=(cal_ang, 0.0, 0.0),
        bevel=0.015,
    )

    # Sculpted 5-Spoke Forged Star Rim + Yellow Ferrari Center Hub Cap
    face_x = side * (hw * 0.84)
    hub_x = side * (hw * 0.68)
    m.add_cylinder(MAT_ALLOY, 0.068, 0.074, 0.055, (hub_x, 0.0, 0.0), rot_euler=(0.0, 0.0, math.pi * 0.5), segs=18)
    m.add_cylinder(MAT_YELLOW, 0.034, 0.034, 0.022, (face_x - side * 0.01, 0.0, 0.0), rot_euler=(0.0, 0.0, math.pi * 0.5), segs=14)

    # 5 Star Spokes (twin V-split ribs for each of 5 star points)
    for s in range(5):
        a0 = (s / 5.0) * 2.0 * math.pi
        for split in (-0.095, 0.095):
            r_in = 0.058
            r_out = r_rim * 0.96
            ang_out = a0 + split * 0.75
            ang_in = a0 + split * 0.35
            p_in = np.array([hub_x, math.cos(ang_in) * r_in, math.sin(ang_in) * r_in], dtype=np.float32)
            p_out = np.array([face_x, math.cos(ang_out) * r_out, math.sin(ang_out) * r_out], dtype=np.float32)
            mid = (p_in + p_out) * 0.5
            d = p_out - p_in
            sp_len = float(np.linalg.norm(d))
            # Rotate spoke box along radial vector in YZ plane + concave camber toward hub
            rot_x = -math.atan2(d[2], d[1])
            rot_z = math.atan2(d[0], math.hypot(d[1], d[2]))
            m.add_box(MAT_ALLOY, tuple(mid), (0.022, sp_len, 0.026), rot_euler=(rot_x, 0.0, -rot_z), bevel=0.005)

    return m


# ---------------------------------------------------------------------------
# Binary glTF 2.0 (.glb) Writer
# ---------------------------------------------------------------------------
def export_glb(meshes: list[MultiMatMesh], anchors: list[tuple[str, tuple]], materials: list[dict], out_path: str):
    bin_buf = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    nodes = [{"name": "LaFerrariApertaRoot", "children": []}]

    def pad4(b: bytearray):
        while len(b) % 4 != 0:
            b.append(0)

    def add_accessor(arr: np.ndarray, comp_type: int, acc_type: str, target: int, calc_minmax: bool = False) -> int:
        pad4(bin_buf)
        offset = len(bin_buf)
        raw = arr.tobytes()
        bin_buf.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
            "target": target,
        })
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(len(arr)),
            "type": acc_type,
        }
        if calc_minmax and len(arr) > 0:
            acc["min"] = [float(x) for x in np.min(arr, axis=0)]
            acc["max"] = [float(x) for x in np.max(arr, axis=0)]
        acc_idx = len(accessors)
        accessors.append(acc)
        return acc_idx

    total_verts = 0
    total_tris = 0

    for mesh_obj, node_trs in meshes:
        prims = []
        for mat_idx, chunks in sorted(mesh_obj.parts.items()):
            v_list, n_list, i_list = [], [], []
            v_base = 0
            for v, n, ind in chunks:
                v_list.append(v)
                n_list.append(n)
                i_list.append(ind + v_base)
                v_base += len(v)
            V = np.vstack(v_list).astype(np.float32)
            N = np.vstack(n_list).astype(np.float32)
            I = np.concatenate(i_list).astype(np.uint32)
            total_verts += len(V)
            total_tris += len(I) // 3

            pos_acc = add_accessor(V, 5126, "VEC3", 34962, calc_minmax=True)
            nrm_acc = add_accessor(N, 5126, "VEC3", 34962, calc_minmax=False)
            idx_acc = add_accessor(I, 5125, "SCALAR", 34963, calc_minmax=False)
            prims.append({
                "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc},
                "indices": idx_acc,
                "material": mat_idx,
                "mode": 4,
            })

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append({"name": mesh_obj.name, "primitives": prims})
        node_idx = len(nodes)
        node_dict = {"name": mesh_obj.name, "mesh": mesh_idx}
        if "translation" in node_trs:
            node_dict["translation"] = list(node_trs["translation"])
        if "rotation" in node_trs:
            node_dict["rotation"] = list(node_trs["rotation"])
        nodes.append(node_dict)
        nodes[0]["children"].append(node_idx)

    for anc_name, anc_pos in anchors:
        node_idx = len(nodes)
        nodes.append({"name": anc_name, "translation": [float(anc_pos[0]), float(anc_pos[1]), float(anc_pos[2])]})
        nodes[0]["children"].append(node_idx)

    pad4(bin_buf)

    gltf_json = {
        "asset": {"version": "2.0", "generator": "VIT_LaFerrari_Aperta_Generator"},
        "extensionsUsed": ["KHR_materials_clearcoat", "KHR_materials_emissive_strength"],
        "scene": 0,
        "scenes": [{"name": "LaFerrariAperta", "nodes": [0]}],
        "nodes": nodes,
        "meshes": gltf_meshes,
        "materials": materials,
        "buffers": [{"byteLength": len(bin_buf)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf_json, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_buf), 0x004E4942))
        f.write(bin_buf)

    return total_verts, total_tris, os.path.getsize(out_path)


def main():
    mats = build_materials()
    body = build_body_mesh()
    taillights = build_taillights_mesh()
    steer_wheel = build_steering_wheel_mesh()
    w_fl = build_wheel_mesh("Wheel_FL", is_left=True, is_rear=False)
    w_fr = build_wheel_mesh("Wheel_FR", is_left=False, is_rear=False)
    w_rl = build_wheel_mesh("Wheel_RL", is_left=True, is_rear=True)
    w_rr = build_wheel_mesh("Wheel_RR", is_left=False, is_rear=True)

    # Steering wheel tilted ~22 deg toward driver (+Z forward -> tilt backward around X)
    sw_tilt = -0.36
    sw_quat = [math.sin(sw_tilt * 0.5), 0.0, 0.0, math.cos(sw_tilt * 0.5)]

    meshes_with_xf = [
        (body, {}),
        (taillights, {}),
        (steer_wheel, {"translation": [0.36, 0.665, 0.41], "rotation": sw_quat}),
        (w_fl, {"translation": [0.835, 0.355, 1.36]}),
        (w_fr, {"translation": [-0.835, 0.355, 1.36]}),
        (w_rl, {"translation": [0.865, 0.355, -1.29]}),
        (w_rr, {"translation": [-0.865, 0.355, -1.29]}),
    ]
    anchors = [
        ("DriverSeatAnchor", (0.36, 0.23, 0.08)),
        ("PassengerSeatAnchor", (-0.36, 0.23, 0.08)),
    ]

    verts, tris, size_b = export_glb(meshes_with_xf, anchors, mats, OUT_GLB)
    print(f"Exported LaFerrari Aperta GLB -> {OUT_GLB}")
    print(f"Stats: vertices={verts}, triangles={tris}, size_bytes={size_b}")


if __name__ == "__main__":
    main()
