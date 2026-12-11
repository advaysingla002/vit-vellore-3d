import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function isGrassInstancedMesh(node) {
  if (!node?.isInstancedMesh) return false;
  const cacheKey = node.material?.customProgramCacheKey?.() || '';
  if (cacheKey.includes('grass')) return true;
  const geo = node.geometry;
  if (
    !node.castShadow &&
    !node.receiveShadow &&
    geo?.attributes?.color &&
    !geo?.attributes?.uv &&
    geo?.attributes?.position?.count <= 36
  ) {
    return true;
  }
  return false;
}

function isSkippedNode(node) {
  if (!node) return true;
  if (node.userData?.skipGodotExport || node.userData?.dynamic) return true;
  if (node.isLight || node.isCamera || node.isPoints || node.isLine || node.isSprite || node.isSkinnedMesh) {
    return true;
  }
  if (node.material?.userData?.isLampHalo) return true;
  if (!Array.isArray(node.material) && node.material?.blending === THREE.AdditiveBlending) {
    return true;
  }
  if (isGrassInstancedMesh(node)) return true;
  return false;
}

function ensureIndexedValidGeometry(geo) {
  if (!geo || !geo.attributes?.position || geo.attributes.position.count === 0) return null;
  const cloned = geo.clone();
  if (!cloned.attributes.normal) {
    cloned.computeVertexNormals();
  }
  if (!cloned.index) {
    const count = cloned.attributes.position.count;
    const indices = new Uint32Array(count);
    for (let i = 0; i < count; i++) indices[i] = i;
    cloned.setIndex(new THREE.BufferAttribute(indices, 1));
  }
  // Remove tangent or custom shader attributes that aren't standard glTF attributes
  for (const attrName of Object.keys(cloned.attributes)) {
    if (!['position', 'normal', 'uv', 'uv1', 'uv2', 'color'].includes(attrName)) {
      cloned.deleteAttribute(attrName);
    }
  }
  return cloned;
}

function prepareMaterialForExport(mat) {
  if (Array.isArray(mat)) {
    return mat.map((m) => prepareMaterialForExport(m));
  }
  if (!mat) {
    return new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.8 });
  }
  if (mat.isShaderMaterial) {
    const preset = mat.userData?.presetId;
    const shallow = mat.uniforms?.uShallowColor?.value
      ? mat.uniforms.uShallowColor.value.clone()
      : new THREE.Color(0x2fa8cc);
    return new THREE.MeshStandardMaterial({
      name: preset === 'pool' ? '__VIT_WATER_POOL__' : '__VIT_WATER_LAKE__',
      color: shallow,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
  }
  return mat;
}

function bakeInstancedMesh(instMesh) {
  const count = instMesh.count || 0;
  if (count <= 0) return null;
  const baseGeo = ensureIndexedValidGeometry(instMesh.geometry);
  if (!baseGeo) return null;

  const hasInstColor = Boolean(instMesh.instanceColor);
  const instColor = new THREE.Color();
  const mat4 = new THREE.Matrix4();
  const outGroup = new THREE.Group();
  outGroup.name = instMesh.name || 'BakedInstances';
  outGroup.position.copy(instMesh.position);
  outGroup.quaternion.copy(instMesh.quaternion);
  outGroup.scale.copy(instMesh.scale);

  const vertsPerInst = baseGeo.attributes.position.count;
  const chunkMaxInstances = Math.max(1, Math.floor(45000 / Math.max(1, vertsPerInst)));
  const mat = prepareMaterialForExport(instMesh.material);

  for (let start = 0; start < count; start += chunkMaxInstances) {
    const end = Math.min(count, start + chunkMaxInstances);
    const geos = [];
    for (let i = start; i < end; i++) {
      instMesh.getMatrixAt(i, mat4);
      const g = baseGeo.clone();
      g.applyMatrix4(mat4);
      if (hasInstColor) {
        instMesh.getColorAt(i, instColor);
        const cAttr = g.attributes.color;
        const n = g.attributes.position.count;
        const arr = new Float32Array(n * 3);
        for (let v = 0; v < n; v++) {
          const r = cAttr ? cAttr.getX(v) * instColor.r : instColor.r;
          const gr = cAttr ? cAttr.getY(v) * instColor.g : instColor.g;
          const b = cAttr ? cAttr.getZ(v) * instColor.b : instColor.b;
          arr[v * 3] = r;
          arr[v * 3 + 1] = gr;
          arr[v * 3 + 2] = b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      }
      geos.push(g);
    }

    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) {
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = instMesh.castShadow;
      m.receiveShadow = instMesh.receiveShadow;
      m.name = `${outGroup.name}_part${Math.floor(start / chunkMaxInstances)}`;
      outGroup.add(m);
    }
  }

  baseGeo.dispose();
  return outGroup;
}

function isPrimaryGroundMesh(node) {
  if (!node?.isMesh || node.isInstancedMesh) return false;
  if (node.geometry?.type !== 'ShapeGeometry') return false;
  node.updateWorldMatrix(true, false);
  const box = new THREE.Box3().setFromObject(node);
  const size = new THREE.Vector3();
  box.getSize(size);
  return size.x > 400 && size.z > 300;
}

function cloneSubtreeForExport(node, filterFn = null, stats = { meshes: 0, tris: 0 }) {
  if (isSkippedNode(node)) return null;
  if (filterFn && !filterFn(node)) return null;

  if (node.isInstancedMesh) {
    const baked = bakeInstancedMesh(node);
    if (!baked) return null;
    baked.traverse((ch) => {
      if (ch.isMesh) {
        stats.meshes += 1;
        const idx = ch.geometry.index;
        stats.tris += idx ? Math.floor(idx.count / 3) : Math.floor(ch.geometry.attributes.position.count / 3);
      }
    });
    return baked;
  }

  if (node.isMesh) {
    const validGeo = ensureIndexedValidGeometry(node.geometry);
    if (!validGeo) return null;
    const mat = prepareMaterialForExport(node.material);
    const clonedMesh = new THREE.Mesh(validGeo, mat);
    clonedMesh.name = node.name || '';
    clonedMesh.position.copy(node.position);
    clonedMesh.quaternion.copy(node.quaternion);
    clonedMesh.scale.copy(node.scale);
    clonedMesh.castShadow = node.castShadow;
    clonedMesh.receiveShadow = node.receiveShadow;
    stats.meshes += 1;
    stats.tris += validGeo.index
      ? Math.floor(validGeo.index.count / 3)
      : Math.floor(validGeo.attributes.position.count / 3);
    if (node.children?.length) {
      for (const c of node.children) {
        const cc = cloneSubtreeForExport(c, filterFn, stats);
        if (cc) clonedMesh.add(cc);
      }
    }
    return clonedMesh;
  }

  const outGroup = new THREE.Group();
  outGroup.name = node.name || '';
  outGroup.position.copy(node.position);
  outGroup.quaternion.copy(node.quaternion);
  outGroup.scale.copy(node.scale);

  for (const child of node.children || []) {
    const clonedChild = cloneSubtreeForExport(child, filterFn, stats);
    if (clonedChild) outGroup.add(clonedChild);
  }

  if (outGroup.children.length === 0) return null;
  return outGroup;
}

function createStatusOverlay() {
  const el = document.createElement('div');
  el.id = 'godot-export-overlay';
  Object.assign(el.style, {
    position: 'fixed',
    top: '16px',
    left: '16px',
    zIndex: '99999',
    background: 'rgba(10, 14, 24, 0.92)',
    color: '#e2e8f0',
    padding: '14px 18px',
    borderRadius: '10px',
    fontFamily: 'monospace',
    fontSize: '13px',
    border: '1px solid #38bdf8',
    maxWidth: '520px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.45)',
  });
  el.textContent = 'Godot 4 GLB Export initializing...';
  document.body.appendChild(el);
  return el;
}

function disposeExportTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

function normalizeLandmarks(landmarks) {
  const seen = new Set();
  const out = [];
  for (const lm of landmarks || []) {
    if (!lm || !lm.name) continue;
    const p = lm.position || lm.pos || lm;
    const x = Number(p.x ?? 0);
    const y = Number(p.y ?? 1.5);
    const z = Number(p.z ?? 0);
    if (Number.isNaN(x) || Number.isNaN(z)) continue;
    const key = `${lm.name}|${Math.round(x)}|${Math.round(z)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name: lm.name,
      id: lm.id || lm.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      category: lm.category || 'Campus',
      position: [Number(x.toFixed(2)), Number(Math.max(1.2, y).toFixed(2)), Number(z.toFixed(2))],
    });
  }
  return out;
}

export async function exportCampusToGodot({ zoneRegistry, transitInfra }) {
  const overlay = createStatusOverlay();
  const exporter = new GLTFExporter();
  const manifestModels = [];

  const setStatus = (msg) => {
    overlay.textContent = msg;
    console.log('[GodotExport]', msg);
  };

  async function exportChunk(id, category, buildRootFn) {
    const stats = { meshes: 0, tris: 0 };
    const root = buildRootFn(stats);
    if (!root || stats.meshes === 0) {
      console.warn(`[GodotExport] Skipping empty chunk ${id}`);
      return;
    }

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    box.getCenter(center);

    const glbBuffer = await exporter.parseAsync(root, {
      binary: true,
      onlyVisible: false,
    });

    const resp = await fetch(`/__export-glb?name=${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: glbBuffer,
    });
    if (!resp.ok) {
      throw new Error(`Failed uploading ${id}.glb: HTTP ${resp.status}`);
    }
    const result = await resp.json();

    disposeExportTree(root);

    manifestModels.push({
      id,
      file: `res://assets/models/${result.file}`,
      category,
      meshes: stats.meshes,
      triangles: stats.tris,
      bytes: result.bytes,
      bounds: {
        min: [Number(box.min.x.toFixed(2)), Number(box.min.y.toFixed(2)), Number(box.min.z.toFixed(2))],
        max: [Number(box.max.x.toFixed(2)), Number(box.max.y.toFixed(2)), Number(box.max.z.toFixed(2))],
        center: [Number(center.x.toFixed(2)), Number(center.y.toFixed(2)), Number(center.z.toFixed(2))],
      },
    });
  }

  try {
    // 1. Separate terrain ground mesh from envGroup
    setStatus('Exporting terrain.glb...');
    await exportChunk('terrain', 'terrain', (stats) => {
      if (!zoneRegistry.envGroup) return null;
      const g = new THREE.Group();
      g.name = 'CampusTerrain';
      g.position.copy(zoneRegistry.envGroup.position);
      g.quaternion.copy(zoneRegistry.envGroup.quaternion);
      g.scale.copy(zoneRegistry.envGroup.scale);
      for (const ch of zoneRegistry.envGroup.children) {
        if (isPrimaryGroundMesh(ch)) {
          const cloned = cloneSubtreeForExport(ch, null, stats);
          if (cloned) g.add(cloned);
        }
      }
      return g;
    });

    // 2. Roads, curbs, plazas, lamps & road corridor props
    setStatus('Exporting roads_and_paths.glb...');
    await exportChunk('roads_and_paths', 'infrastructure', (stats) => {
      const container = new THREE.Group();
      container.name = 'RoadsAndPaths';
      if (zoneRegistry.envGroup) {
        const envRoads = cloneSubtreeForExport(
          zoneRegistry.envGroup,
          (n) => !isPrimaryGroundMesh(n),
          stats
        );
        if (envRoads) container.add(envRoads);
      }
      if (zoneRegistry.sportsRoadGroup) {
        const spRoads = cloneSubtreeForExport(zoneRegistry.sportsRoadGroup, null, stats);
        if (spRoads) container.add(spRoads);
      }
      if (transitInfra?.group) {
        const tr = cloneSubtreeForExport(transitInfra.group, null, stats);
        if (tr) container.add(tr);
      }
      return container;
    });

    // 3. Export each building / campus precinct chunk independently for Godot occlusion culling + LODs
    const zoneSpecs = [
      ['Main_Block', 'academic', zoneRegistry.mainBldgGroup],
      ['Main_Gate_Exterior', 'exterior', zoneRegistry.mainGateExteriorGroup],
      ['CDMM_Block', 'academic', zoneRegistry.cdmmGroup],
      ['GDN_Hospital', 'academic', zoneRegistry.gdnGroup],
      ['Library', 'academic', zoneRegistry.libraryGroup],
      ['SMV_Block', 'academic', zoneRegistry.smvGroup],
      ['Anna_Auditorium', 'academic', zoneRegistry.annaGroup],
      ['Girls_Hostel_12F', 'hostel', zoneRegistry.girlsHostelGroup],
      ['Technology_Tower', 'academic', zoneRegistry.ttGroup],
      ['Silver_Jubilee_Tower', 'academic', zoneRegistry.sjtGroup],
      ['PRP_And_MGB', 'academic', zoneRegistry.prpGroup],
      ['East_Campus_Hostels', 'hostel', zoneRegistry.eastCampusGroup],
      ['Railway_Corridor', 'infrastructure', zoneRegistry.railwayGroup],
      ['Walkway_Sheds', 'infrastructure', zoneRegistry.walkwayShedsGroup],
      ['Kalpana_Chawla_Ground', 'grounds', zoneRegistry.kcGroundGroup],
      ['Parking_Lot', 'infrastructure', zoneRegistry.parkingGroup],
      ['Foodys_Greenos', 'food', zoneRegistry.foodysGroup],
      ['East_Food_Plaza', 'food', zoneRegistry.eastFoodGroup],
      ['Woodys_Garden', 'food', zoneRegistry.woodysGroup],
      ['VIT_Lake', 'water', zoneRegistry.vitLakeGroup],
      ['Sports_Complex', 'sports', zoneRegistry.sportsComplexGroup],
      ['TT_Sports', 'sports', zoneRegistry.ttSportsGroup],
      ['Mens_Hostels_HJ', 'hostel', zoneRegistry.mensHostelGroup],
      ['Mens_Hostels_AC', 'hostel', zoneRegistry.mensHostelACGroup],
      ['Mens_Hostels_East_STP', 'hostel', zoneRegistry.mensHostelEastGroup],
      ['Mens_Hostels_North_CO2', 'hostel', zoneRegistry.mensHostelNorthGroup],
      ['Mens_Hostels_FarEast', 'hostel', zoneRegistry.mensHostelFarEastGroup],
      ['North_Sports_Pool_Helipad', 'sports', zoneRegistry.northSportsGroup],
    ];

    for (let i = 0; i < zoneSpecs.length; i++) {
      const [id, category, group] = zoneSpecs[i];
      if (!group) continue;
      setStatus(`Exporting [${i + 1}/${zoneSpecs.length}] ${id}.glb...`);
      await exportChunk(id, category, (stats) => cloneSubtreeForExport(group, null, stats));
    }

    const manifest = {
      exportedAt: new Date().toISOString(),
      campusName: 'VIT Vellore 3D Campus',
      playerSpawn: { position: [0.0, 1.2, 50.0], rotationYDeg: 0.0 },
      carSpawn: { position: [12.0, 1.0, 36.0], rotationYDeg: 0.0 },
      models: manifestModels,
      landmarks: normalizeLandmarks(zoneRegistry.landmarks),
    };

    const mResp = await fetch('/__export-manifest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(manifest, null, 2),
    });
    if (!mResp.ok) {
      throw new Error(`Manifest upload failed: HTTP ${mResp.status}`);
    }

    const totalMB = (manifestModels.reduce((a, b) => a + b.bytes, 0) / (1024 * 1024)).toFixed(2);
    const totalTris = manifestModels.reduce((a, b) => a + b.triangles, 0);
    setStatus(`DONE! Exported ${manifestModels.length} GLBs (${totalMB} MB, ${totalTris.toLocaleString()} tris).`);
    window.__GODOT_EXPORT_DONE__ = {
      ok: true,
      count: manifestModels.length,
      totalMB: Number(totalMB),
      totalTris,
      files: manifestModels.map((m) => m.id),
    };
  } catch (err) {
    console.error('[GodotExport] Failed:', err);
    overlay.style.borderColor = '#ef4444';
    overlay.textContent = `EXPORT ERROR: ${err?.message || err}`;
    window.__GODOT_EXPORT_DONE__ = { ok: false, error: String(err?.message || err) };
  }
}

function vec3Arr(v, fallback = [0, 0, 0]) {
  if (!v) return fallback;
  return [
    Number((v.x ?? fallback[0]).toFixed(2)),
    Number((v.y ?? fallback[1]).toFixed(2)),
    Number((v.z ?? fallback[2]).toFixed(2)),
  ];
}

function serializeInteriorTrigger(t) {
  if (!t) return null;
  return {
    id: t.id || '',
    label: t.label || 'Doorway',
    action: t.action || 'exit-interior',
    position: vec3Arr(t.position),
    radius: Number((t.radius ?? 3.0).toFixed(2)),
    targetPos: t.targetPos ? vec3Arr(t.targetPos) : null,
    targetInterior: t.targetInterior || null,
    spawnKey: t.spawnKey || null,
    exitSide: t.exitSide || null,
    returnSpawn: t.returnSpawn ? vec3Arr(t.returnSpawn) : null,
  };
}

export async function exportInteriorsToGodot({ zoneRegistry }) {
  const overlay = createStatusOverlay();
  const exporter = new GLTFExporter();
  const setStatus = (msg) => {
    overlay.textContent = msg;
    console.log('[GodotInteriorsExport]', msg);
  };

  try {
    const factories = zoneRegistry.interiors?._factories;
    if (!factories) throw new Error('No interiors registry found');
    const ids = Array.from(factories.keys());
    const exportedInteriors = {};

    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      setStatus(`Exporting interior [${i + 1}/${ids.length}] ${id}.glb...`);
      const factory = factories.get(id);
      const interior = factory();
      if (!interior || !interior.group) continue;

      interior.group.updateMatrixWorld(true);
      const lights = [];
      interior.group.traverse((obj) => {
        if (obj.isPointLight || obj.isSpotLight) {
          const wp = new THREE.Vector3();
          obj.getWorldPosition(wp);
          lights.push({
            pos: vec3Arr(wp),
            color: `#${(obj.color ? obj.color.getHexString() : 'fff5e4')}`,
            distance: Number((obj.distance || 24).toFixed(1)),
            intensity: Number((obj.intensity || 16).toFixed(1)),
          });
        }
      });

      const stats = { meshes: 0, tris: 0 };
      const clonedRoot = cloneSubtreeForExport(
        interior.group,
        (node) => node === interior.group || node.visible !== false,
        stats
      );

      if (clonedRoot && stats.meshes > 0) {
        const glbBuffer = await exporter.parseAsync(clonedRoot, {
          binary: true,
          onlyVisible: false,
        });
        const resp = await fetch(`/__export-glb?sub=interiors&name=${encodeURIComponent(id)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: glbBuffer,
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${id}.glb`);
        const resJson = await resp.json();

        exportedInteriors[id] = {
          id,
          file: `res://assets/models/interiors/${resJson.file}`,
          meshes: stats.meshes,
          triangles: stats.tris,
          bytes: resJson.bytes,
          spawnPoint: vec3Arr(interior.spawnPoint, [0, 0.2, 8]),
          backSpawnPoint: interior.backSpawnPoint ? vec3Arr(interior.backSpawnPoint) : null,
          exitTrigger: serializeInteriorTrigger(interior.exitTrigger),
          backExitTrigger: serializeInteriorTrigger(interior.backExitTrigger),
          liftTriggers: (interior.liftTriggers || []).map(serializeInteriorTrigger).filter(Boolean),
          lights,
        };
      }

      disposeExportTree(clonedRoot);
      disposeExportTree(interior.group);
      zoneRegistry.collisionManager?.clearGroup(id);
    }

    const exteriorTriggers = (zoneRegistry.exteriorTriggers || [])
      .map(serializeInteriorTrigger)
      .filter((t) => t && t.targetInterior && exportedInteriors[t.targetInterior]);

    const manifestPayload = {
      exportedAt: new Date().toISOString(),
      totalInteriors: Object.keys(exportedInteriors).length,
      totalExteriorTriggers: exteriorTriggers.length,
      interiors: exportedInteriors,
      exteriorTriggers,
    };

    const mResp = await fetch('/__export-interiors-manifest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(manifestPayload, null, 2),
    });
    if (!mResp.ok) throw new Error(`Interiors manifest HTTP ${mResp.status}`);

    const totalMB = (
      Object.values(exportedInteriors).reduce((s, v) => s + v.bytes, 0) /
      (1024 * 1024)
    ).toFixed(2);
    setStatus(
      `DONE! Exported ${Object.keys(exportedInteriors).length} Interiors (${totalMB} MB) & ${exteriorTriggers.length} doorway triggers.`
    );
    window.__GODOT_INTERIORS_DONE__ = true;
  } catch (err) {
    console.error('[GodotInteriorsExport] Error:', err);
    overlay.style.borderColor = '#ef4444';
    overlay.textContent = `INTERIOR EXPORT ERROR: ${err?.message || err}`;
    window.__GODOT_INTERIORS_DONE__ = false;
  }
}
