import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LANDMARKS, ROAD_HALF, roadPath } from "./path";
import { facadeTextures, signTexture, softDotTexture, warningSignTexture, type SignSpec } from "./textures";
import { mulberry32, type QualitySettings } from "./common";

/** Box with facade-scaled UVs + vertex colour (top face samples plain wall). */
export function facadeBox(w: number, h: number, d: number, color: THREE.ColorRepresentation): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const faceW = [d, d, 1, 1, w, w];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      if (f === 2 || f === 3) uv.setXY(k, 0.02, 0.02);
      else uv.setXY(k, (uv.getX(k) * faceW[f]) / 12, (uv.getY(k) * h) / 12.8);
    }
  }
  const c = new THREE.Color(color);
  const colors = new Float32Array(g.getAttribute("position").count * 3);
  for (let i = 0; i < colors.length; i += 3) {
    colors[i] = c.r;
    colors[i + 1] = c.g;
    colors[i + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.translate(0, h / 2, 0);
  return g;
}

export function plainGeo(g: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  const ng = g.index ? g.toNonIndexed() : g;
  const uv = ng.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.02, 0.02);
  const c = new THREE.Color(color);
  const colors = new Float32Array(ng.getAttribute("position").count * 3);
  for (let i = 0; i < colors.length; i += 3) {
    colors[i] = c.r;
    colors[i + 1] = c.g;
    colors[i + 2] = c.b;
  }
  ng.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return ng;
}

export interface Environment {
  group: THREE.Group;
  setLamp(k: number): void;
  facadeMat: THREE.MeshStandardMaterial;
}

export function buildEnvironment(q: QualitySettings): Environment {
  const group = new THREE.Group();
  group.name = "environment";
  const rnd = mulberry32(2024);
  const L = roadPath.length;
  const facade = facadeTextures();
  const facadeMat = new THREE.MeshStandardMaterial({
    map: facade.colour,
    emissiveMap: facade.emissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.9,
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
  });
  const frame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };

  // ---------------- street lights (instanced) ---------------------------------
  const lampBodyGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.07, 0.11, 8.2, 8).translate(0, 4.1, 0),
    new THREE.BoxGeometry(4.2, 0.1, 0.1).translate(2.0, 8.1, 0),
    new THREE.BoxGeometry(1.1, 0.14, 0.42).translate(3.9, 8.0, 0),
  ])!;
  const lampHeadGeo = new THREE.BoxGeometry(0.95, 0.04, 0.34).translate(3.9, 7.9, 0);
  const lampPositions: { x: number; z: number; yaw: number; hx: number; hz: number }[] = [];
  for (let s = 14, k = 0; s < L - 4; s += 30, k++) {
    const side = k % 2 === 0 ? 1 : -1;
    roadPath.frame(s, side * (ROAD_HALF + 2.9), frame);
    const dx = -frame.lx * side;
    const dz = -frame.lz * side;
    const yaw = Math.atan2(-dz, dx);
    lampPositions.push({ x: frame.x, z: frame.z, yaw, hx: frame.x + dx * 3.9, hz: frame.z + dz * 3.9 });
  }
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.5, metalness: 0.7 });
  const lamps = new THREE.InstancedMesh(lampBodyGeo, lampMat, lampPositions.length);
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd88a, emissiveIntensity: 3 });
  const heads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampPositions.length);
  const m4 = new THREE.Matrix4();
  const qn = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDotTexture(), color: 0xffc766, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), lampPositions.length);
  lampPositions.forEach((l, i) => {
    e.set(0, l.yaw, 0);
    qn.setFromEuler(e);
    m4.compose(new THREE.Vector3(l.x, 0, l.z), qn, one);
    lamps.setMatrixAt(i, m4);
    heads.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(l.hx, 0.05, l.hz), qn, one);
    pool.setMatrixAt(i, m4);
  });
  lamps.castShadow = true;
  group.add(lamps, heads, pool);
  // halos
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute("position", new THREE.Float32BufferAttribute(lampPositions.flatMap((l) => [l.hx, 7.8, l.hz]), 3));
  const haloMat = new THREE.PointsMaterial({ map: softDotTexture(), color: 0xffcf7a, size: 7, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  group.add(new THREE.Points(haloGeo, haloMat));

  // ---------------- trees (instanced) -------------------------------------------
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.4, 6).translate(0, 1.7, 0);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const pos = crownGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const n = 0.82 + (Math.sin(pos.getX(i) * 7.1) * Math.cos(pos.getZ(i) * 6.3) + 1) * 0.12;
    pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n * 0.9, pos.getZ(i) * n);
  }
  crownGeo.computeVertexNormals();
  const treePos: { x: number; z: number; sc: number; tint: number }[] = [];
  const treeStep = 9 / q.density;
  for (let s = 3; s < L; s += treeStep * (0.7 + rnd() * 0.7)) {
    for (const side of [1, -1]) {
      if (rnd() < 0.18) continue;
      const lat = side * (ROAD_HALF + 4.6 + (rnd() < 0.55 ? rnd() * 2.2 : 6 + rnd() * 26));
      if (s > 775 && (side === 1 || Math.abs(lat) < 40)) continue; // school plaza + approach
      if (Math.abs(s - LANDMARKS.busStop) < 12 && side === 1) continue;
      if (Math.abs(s - LANDMARKS.gate) < 9) continue;
      roadPath.frame(s, lat, frame);
      treePos.push({ x: frame.x, z: frame.z, sc: 0.8 + rnd() * 0.9, tint: rnd() });
    }
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 1 }), treePos.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: false }), treePos.length * 2);
  const col = new THREE.Color();
  treePos.forEach((t, i) => {
    e.set(0, rnd() * 6.28, 0);
    qn.setFromEuler(e);
    m4.compose(new THREE.Vector3(t.x, 0, t.z), qn, new THREE.Vector3(t.sc, t.sc, t.sc));
    trunks.setMatrixAt(i, m4);
    for (let k = 0; k < 2; k++) {
      const r = (k === 0 ? 2.6 : 1.9) * t.sc;
      const y = (k === 0 ? 4.3 : 6.3) * t.sc;
      m4.compose(new THREE.Vector3(t.x + (k ? 0.2 : 0), y, t.z), qn, new THREE.Vector3(r, r * 0.9, r));
      crowns.setMatrixAt(i * 2 + k, m4);
      if (t.tint > 0.88) col.setHSL(0.02 + rnd() * 0.04, 0.55, 0.2 + k * 0.03); // gulmohar
      else col.setHSL(0.27 + t.tint * 0.09, 0.4, 0.13 + k * 0.035 + rnd() * 0.03);
      crowns.setColorAt(i * 2 + k, col);
    }
  });
  trunks.castShadow = crowns.castShadow = true;
  trunks.receiveShadow = crowns.receiveShadow = true;
  group.add(trunks, crowns);

  // ---------------- roadside buildings (merged) ---------------------------------
  const bGeos: THREE.BufferGeometry[] = [];
  const tints = [0xbfb6a4, 0xa9a69c, 0xc9b49a, 0x9aa1a6, 0xb7a58f, 0xd0c8b8, 0x8f98a0];
  const ranges: [number, number][] = [
    [98, 330],
    [436, 640],
  ];
  for (const [a, b] of ranges) {
    for (const side of [1, -1]) {
      for (let s = a + rnd() * 10; s < b; s += (20 + rnd() * 14) / q.density) {
        if (side === 1 && Math.abs(s - LANDMARKS.busStop) < 14) continue;
        const w = 9 + rnd() * 9;
        const d = 8 + rnd() * 6;
        const h = 7 + Math.floor(rnd() * 5) * 3.2;
        const lat = side * (ROAD_HALF + 3.1 + 5.5 + d / 2 + rnd() * 4);
        roadPath.frame(s, lat, frame);
        const g = facadeBox(w, h, d, tints[Math.floor(rnd() * tints.length)]);
        g.rotateY(frame.yaw);
        g.translate(frame.x, 0, frame.z);
        bGeos.push(g);
        // roof tank
        const tank = plainGeo(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 10), 0x15171a);
        tank.translate(0, h + 0.75, 0).rotateY(frame.yaw).translate(frame.x + frame.tx * 2, 0, frame.z + frame.tz * 2);
        bGeos.push(tank);
        // shopfront band (emissive yellow board) on road-facing side
        const sb = new THREE.BoxGeometry(w * 0.7, 0.8, 0.2);
        const sbg = plainGeo(sb, 0x2a2a2a);
        sbg.translate(0, 3.6, (side === 1 ? -1 : 1) * (d / 2 + 0.1));
        sbg.rotateY(frame.yaw).translate(frame.x, 0, frame.z);
        bGeos.push(sbg);
      }
    }
  }
  if (bGeos.length) {
    const merged = mergeGeometries(bGeos.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
    const mesh = new THREE.Mesh(merged, facadeMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ---------------- distant skyline ---------------------------------------------
  const cityGeos: THREE.BufferGeometry[] = [];
  const cityN = Math.round(90 * q.density);
  for (let i = 0; i < cityN; i++) {
    const s = rnd() * (L + 160) - 60;
    const side = rnd() < 0.5 ? 1 : -1;
    const lat = side * (120 + rnd() * 220);
    const w = 14 + rnd() * 22;
    const h = 30 + rnd() * 130;
    roadPath.frame(Math.min(L, Math.max(0, s)), lat, frame);
    const g = facadeBox(w, h, 12 + rnd() * 18, [0x3a4046, 0x30363c, 0x464c52][i % 3]);
    g.rotateY(rnd() * 3);
    g.translate(frame.x, 0, frame.z);
    cityGeos.push(g.index ? g.toNonIndexed() : g);
  }
  const cityMat = facadeMat.clone();
  cityMat.emissiveIntensity = 0.7;
  const city = new THREE.Mesh(mergeGeometries(cityGeos, false)!, cityMat);
  group.add(city);

  // ---------------- signs ---------------------------------------------------------
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x6d7378, roughness: 0.5, metalness: 0.8 });
  const addSign = (s: number, side: number, spec: SignSpec, w = 2.6, h = 1.3, hgt = 3.4, lat = ROAD_HALF + 1.8) => {
    const f = roadPath.frame(s, side * lat);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, hgt + h / 2, 8), poleMat);
    pole.position.set(f.x, (hgt + h / 2) / 2, f.z);
    pole.castShadow = true;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTexture(spec), roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide }));
    board.position.set(f.x, hgt, f.z);
    board.rotation.y = f.yaw + Math.PI;
    board.castShadow = true;
    group.add(pole, board);
  };
  addSign(112, 1, { title: "SCHOOL ZONE", sub: "Speed limit 25 km/h", bg: "#ffd21f", fg: "#101010" });
  addSign(262, -1, { title: "TRACKIT STOP 4", sub: "Greenfield North · 410 m", bg: "#14181b", fg: "#ffd21f", arrow: "up" });
  addSign(380, 1, { title: "BUS STOP", sub: "School buses only", bg: "#ffd21f", fg: "#101010" }, 2.2, 1.1, 2.8, ROAD_HALF + 1.1);
  addSign(582, -1, { title: "SLOW", sub: "Children crossing ahead", bg: "#f5f5f2", fg: "#c91818" });
  addSign(724, 1, { title: "SCHOOL", sub: "Greenfield Public · 100 m", bg: "#0e5a3a", fg: "#f5f5f2", arrow: "up" });
  // warning diamonds
  const warnTex = warningSignTexture();
  for (const [s, side] of [[LANDMARKS.crossingA - 14, 1], [LANDMARKS.crossingB - 18, 1], [LANDMARKS.crossingB - 18, -1]] as [number, number][]) {
    const f = roadPath.frame(s, side * (ROAD_HALF + 1.6));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), poleMat);
    pole.position.set(f.x, 1.5, f.z);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.4, side: THREE.DoubleSide }));
    b.position.set(f.x, 3.2, f.z);
    b.rotation.y = f.yaw + Math.PI;
    group.add(pole, b);
  }
  // overhead gantries
  const gantry = (s: number, spec: SignSpec) => {
    const f = roadPath.frame(s, 0);
    const yaw = f.yaw;
    const span = (ROAD_HALF + 3.2) * 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span, 0.3, 0.3), poleMat);
    beam.position.set(f.x, 6.1, f.z);
    beam.rotation.y = yaw;
    group.add(beam);
    for (const side of [1, -1]) {
      const pf = roadPath.frame(s, side * (ROAD_HALF + 3.2));
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8), poleMat);
      p.position.set(pf.x, 3.1, pf.z);
      p.castShadow = true;
      group.add(p);
    }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2), new THREE.MeshStandardMaterial({ map: signTexture(spec), roughness: 0.4, side: THREE.DoubleSide }));
    board.position.set(f.x, 4.9, f.z);
    board.rotation.y = yaw + Math.PI;
    board.castShadow = true;
    group.add(board);
  };
  gantry(150, { title: "SCHOOL ZONE AHEAD", sub: "Drive slow · Watch for children", bg: "#ffd21f", fg: "#101010", arrow: "up" });
  gantry(520, { title: "GREENFIELD PUBLIC SCHOOL", sub: "310 m", bg: "#0e5a3a", fg: "#f5f5f2", arrow: "up" });

  const setLamp = (k: number) => {
    lampHeadMat.emissiveIntensity = 0.2 + 3.4 * k;
    (pool.material as THREE.MeshBasicMaterial).opacity = 0.42 * k;
    haloMat.opacity = 0.85 * k;
    facadeMat.emissiveIntensity = 0.15 + 1.0 * k;
    cityMat.emissiveIntensity = 0.1 + 0.8 * k;
  };
  setLamp(0.8);

  return { group, setLamp, facadeMat };
}
