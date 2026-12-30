import * as THREE from "three";
import { LANDMARKS, ROAD_HALF, LANE_X, roadPath, type PathFrame } from "./path";
import { grassTexture, kerbTexture, paverTexture, roadTexture, stopMarkTexture } from "./textures";

/** Sweeps a 2D profile [lateral, height] along the road centreline. */
export function sweep(s0: number, s1: number, step: number, profile: [number, number][], vScale: number, offsetY = 0) {
  const stations = Math.max(2, Math.ceil((s1 - s0) / step) + 1);
  const segs = profile.length - 1;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const minL = Math.min(...profile.map((p) => p[0]));
  const rangeL = Math.max(...profile.map((p) => p[0])) - minL || 1;
  const f: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  const rows: PathFrame[] = [];
  for (let i = 0; i < stations; i++) {
    const s = Math.min(s1, s0 + (i * (s1 - s0)) / (stations - 1));
    rows.push({ ...roadPath.frame(s, 0, f) });
  }
  let base = 0;
  for (let k = 0; k < segs; k++) {
    const [la, ya] = profile[k];
    const [lb, yb] = profile[k + 1];
    for (let i = 0; i < stations; i++) {
      const r = rows[i];
      const s = s0 + (i * (s1 - s0)) / (stations - 1);
      pos.push(r.x + r.lx * la, ya + offsetY, r.z + r.lz * la, r.x + r.lx * lb, yb + offsetY, r.z + r.lz * lb);
      uv.push((la - minL) / rangeL, s / vScale, (lb - minL) / rangeL, s / vScale);
      if (i < stations - 1) {
        const a = base + i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    base += stations * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildRoad() {
  const group = new THREE.Group();
  group.name = "road";
  const L = roadPath.length;
  const step = 2.5;

  const rt = roadTexture();
  rt.repeat.set(1, 1);
  const asphalt = new THREE.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 0.6, roughness: 0.66, metalness: 0.05, side: THREE.DoubleSide });
  const road = new THREE.Mesh(sweep(0, L, step, [[-ROAD_HALF, 0], [ROAD_HALF, 0]], 20), asphalt);
  road.receiveShadow = true;
  group.add(road);

  const kt = kerbTexture();
  const kerbMat = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.8, side: THREE.DoubleSide });
  const kerbL = new THREE.Mesh(sweep(0, L, step, [[ROAD_HALF, 0], [ROAD_HALF, 0.16], [ROAD_HALF + 0.5, 0.16], [ROAD_HALF + 0.5, 0]], 4), kerbMat);
  const kerbR = new THREE.Mesh(sweep(0, L, step, [[-ROAD_HALF - 0.5, 0], [-ROAD_HALF - 0.5, 0.16], [-ROAD_HALF, 0.16], [-ROAD_HALF, 0]], 4), kerbMat);
  kerbL.receiveShadow = kerbR.receiveShadow = true;
  kerbL.castShadow = kerbR.castShadow = false;
  group.add(kerbL, kerbR);

  const pt = paverTexture();
  const paverMat = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.85, side: THREE.DoubleSide });
  const w0 = ROAD_HALF + 0.5;
  const walkL = new THREE.Mesh(sweep(0, L, step, [[w0, 0.16], [w0 + 2.6, 0.16]], 2.6), paverMat);
  const walkR = new THREE.Mesh(sweep(0, L, step, [[-w0 - 2.6, 0.16], [-w0, 0.16]], 2.6), paverMat);
  walkL.receiveShadow = walkR.receiveShadow = true;
  group.add(walkL, walkR);

  // verge (dark earth) beyond the footpath, then a huge grass plane
  const gt = grassTexture();
  gt.repeat.set(500, 500);
  const groundMat = new THREE.MeshStandardMaterial({ map: gt, roughness: 1, color: 0xb0b8b0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(130, -0.06, 330);
  ground.receiveShadow = true;
  group.add(ground);

  // ---- painted details ---------------------------------------------------
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xf0f0ea, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const stripeGeo = new THREE.PlaneGeometry(0.5, 3.4);
  stripeGeo.rotateX(-Math.PI / 2);
  const makeCrossing = (s: number) => {
    const n = 11;
    const im = new THREE.InstancedMesh(stripeGeo, paintMat, n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const f = roadPath.frame(s, 0);
    // stripes run along the road direction, spaced across it
    for (let i = 0; i < n; i++) {
      const lat = -4.5 + i * 0.9;
      const x = f.x + f.lx * lat;
      const z = f.z + f.lz * lat;
      e.set(0, f.yaw, 0);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, 0.012, z), q, new THREE.Vector3(1, 1, 1));
      im.setMatrixAt(i, m);
    }
    im.receiveShadow = true;
    group.add(im);
    // stop lines
    for (const [off, lat] of [[-3.0, -2.6], [3.0, 2.6]] as [number, number][]) {
      const ff = roadPath.frame(s + off, lat);
      const sl = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 0.35), paintMat);
      sl.rotation.set(-Math.PI / 2, 0, 0);
      sl.rotation.order = "YXZ";
      sl.rotation.y = ff.yaw;
      sl.position.set(ff.x, 0.012, ff.z);
      group.add(sl);
    }
  };
  makeCrossing(LANDMARKS.crossingA);
  makeCrossing(LANDMARKS.crossingB);

  // school bus stop box + legend
  {
    const f = roadPath.frame(LANDMARKS.busStop + 2, LANE_X + 0.55);
    const tex = stopMarkTexture();
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), mat);
    plane.rotation.order = "YXZ";
    plane.rotation.x = -Math.PI / 2;
    plane.rotation.y = f.yaw + Math.PI;
    plane.position.set(f.x, 0.014, f.z);
    plane.receiveShadow = true;
    group.add(plane);
    // yellow no-parking kerb section
    const y = new THREE.MeshStandardMaterial({ color: 0xffd21f, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
    const yk = new THREE.Mesh(sweep(LANDMARKS.busStop - 8, LANDMARKS.busStop + 12, 2, [[ROAD_HALF - 0.35, 0.012], [ROAD_HALF, 0.012]], 4), y);
    group.add(yk);
  }

  return group;
}
