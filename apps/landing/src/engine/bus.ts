import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { busSignTexture, decalTexture, plateTexture } from "./textures";

/**
 * Procedurally modelled conventional (Type-C style) yellow school bus.
 * Units are metres. Bus faces +Z, left (door side, Indian traffic) is +X.
 */

export interface BusRig {
  root: THREE.Group; // ground contact origin - placed on the road by the timeline
  body: THREE.Group; // sprung mass
  frontPivots: THREE.Group[]; // steering (rotation.y)
  spins: THREE.Group[]; // wheel spin (rotation.x)
  headlights: THREE.SpotLight[];
  headMats: THREE.MeshStandardMaterial[];
  redFlash: THREE.MeshStandardMaterial;
  amberFlash: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  doorLocal: THREE.Vector3;
  wheelRadius: number;
  dispose(): void;
}

export const WHEEL_R = 0.52;
const HALF_W = 1.15;
const REAR_Z = -3.6;
const CAB_FRONT_Z = 1.95;
const ROOF_Y = 2.78;
const SILL = 0.5;
const REAR_AXLE = -1.9;
const FRONT_AXLE = 2.6;
const TRACK = 0.98;

function rrPath(path: THREE.Path, z0: number, z1: number, y0: number, y1: number, r: number) {
  path.moveTo(z0 + r, y0);
  path.lineTo(z1 - r, y0);
  path.quadraticCurveTo(z1, y0, z1, y0 + r);
  path.lineTo(z1, y1 - r);
  path.quadraticCurveTo(z1, y1, z1 - r, y1);
  path.lineTo(z0 + r, y1);
  path.quadraticCurveTo(z0, y1, z0, y1 - r);
  path.lineTo(z0, y0 + r);
  path.quadraticCurveTo(z0, y0, z0 + r, y0);
  return path;
}

export function buildBus(detail = 1): BusRig {
  const seg = (n: number) => Math.max(8, Math.round(n * detail));
  const root = new THREE.Group();
  root.name = "bus";
  const body = new THREE.Group();
  root.add(body);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T) => (geos.push(g), g);
  const trackM = <T extends THREE.Material>(m: T) => (mats.push(m), m);

  // ---- materials -------------------------------------------------------
  const paint = trackM(new THREE.MeshPhysicalMaterial({ color: 0xf0a400, roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const paintDark = trackM(new THREE.MeshStandardMaterial({ color: 0xd99a00, roughness: 0.5, metalness: 0.1 }));
  const black = trackM(new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.55, metalness: 0.2 }));
  const rubber = trackM(new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.92, metalness: 0 }));
  const chrome = trackM(new THREE.MeshStandardMaterial({ color: 0xe4e8ec, roughness: 0.14, metalness: 1 }));
  const steel = trackM(new THREE.MeshStandardMaterial({ color: 0xaeb3b8, roughness: 0.38, metalness: 0.9 }));
  const dark = trackM(new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8, metalness: 0.3 }));
  const seatMat = trackM(new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.75 }));
  const seatAccent = trackM(new THREE.MeshStandardMaterial({ color: 0x3a3320, roughness: 0.8 }));
  const linerMat = trackM(new THREE.MeshStandardMaterial({ color: 0xb9a37a, roughness: 0.9 }));
  const glass = trackM(
    new THREE.MeshPhysicalMaterial({ color: 0x0c1317, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.5, envMapIntensity: 1.6, depthWrite: false, clearcoat: 1 }),
  );
  const ceilingLight = trackM(new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffe3a0, emissiveIntensity: 1.6 }));
  const lensMat = trackM(new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xfff0c0, emissiveIntensity: 1.2, roughness: 0.05, metalness: 0.1 }));
  const amberMat = trackM(new THREE.MeshStandardMaterial({ color: 0xff9a00, emissive: 0xff8a00, emissiveIntensity: 0.9, roughness: 0.3 }));
  const redMat = trackM(new THREE.MeshStandardMaterial({ color: 0xc41414, emissive: 0xff1010, emissiveIntensity: 0.6, roughness: 0.3 }));
  const tailMat = trackM(new THREE.MeshStandardMaterial({ color: 0xa00c0c, emissive: 0xff1c1c, emissiveIntensity: 0.9, roughness: 0.3 }));
  const redFlash = trackM(new THREE.MeshStandardMaterial({ color: 0xc41414, emissive: 0xff1010, emissiveIntensity: 0.4, roughness: 0.3 }));
  const amberFlash = trackM(new THREE.MeshStandardMaterial({ color: 0xff9a00, emissive: 0xff8a00, emissiveIntensity: 0.6, roughness: 0.3 }));

  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
    const mesh = new THREE.Mesh(track(g), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---- side walls (true holes so the interior is visible) --------------
  const wallThickness = 0.07;
  const bevel = { bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 2, curveSegments: seg(10) } as const;
  const wallShape = (doorSide: boolean) => {
    const s = new THREE.Shape();
    s.moveTo(REAR_Z, SILL);
    s.lineTo(REAR_AXLE - 0.72, SILL);
    s.absarc(REAR_AXLE, SILL, 0.72, Math.PI, 0, true);
    s.lineTo(CAB_FRONT_Z, SILL);
    s.lineTo(CAB_FRONT_Z, ROOF_Y - 0.2);
    s.quadraticCurveTo(CAB_FRONT_Z, ROOF_Y, CAB_FRONT_Z - 0.2, ROOF_Y);
    s.lineTo(REAR_Z + 0.2, ROOF_Y);
    s.quadraticCurveTo(REAR_Z, ROOF_Y, REAR_Z, ROOF_Y - 0.2);
    s.closePath();
    for (let i = 0; i < 5; i++) {
      const z0 = -3.35 + i * 0.89;
      s.holes.push(rrPath(new THREE.Path(), z0, z0 + 0.76, 1.62, 2.42, 0.1));
    }
    if (doorSide) s.holes.push(rrPath(new THREE.Path(), 1.12, 1.9, 0.64, 2.62, 0.06));
    else s.holes.push(rrPath(new THREE.Path(), 1.1, 1.86, 1.55, 2.42, 0.1));
    return s;
  };
  for (const side of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(wallShape(side === 1), { depth: wallThickness, ...bevel });
    g.rotateY(-Math.PI / 2);
    g.translate(side === 1 ? HALF_W : -HALF_W + wallThickness, 0, 0);
    add(body, g, paint);
  }

  // ---- roof (crowned) --------------------------------------------------
  {
    const s = new THREE.Shape();
    s.moveTo(-HALF_W, ROOF_Y - 0.02);
    s.lineTo(HALF_W, ROOF_Y - 0.02);
    s.bezierCurveTo(HALF_W, ROOF_Y + 0.1, 0.65, ROOF_Y + 0.2, 0, ROOF_Y + 0.2);
    s.bezierCurveTo(-0.65, ROOF_Y + 0.2, -HALF_W, ROOF_Y + 0.1, -HALF_W, ROOF_Y - 0.02);
    const g = new THREE.ExtrudeGeometry(s, { depth: 5.72, bevelEnabled: false, curveSegments: seg(12) });
    g.translate(0, 0, REAR_Z - 0.04);
    add(body, g, paint);
    // visor
    add(body, new RoundedBoxGeometry(2.34, 0.05, 0.22, 2, 0.02), paint, 0, ROOF_Y - 0.02, CAB_FRONT_Z + 0.1);
    // roof hatch + vent
    add(body, new RoundedBoxGeometry(0.7, 0.07, 0.7, 2, 0.03), paintDark, 0, ROOF_Y + 0.2, -0.6);
    add(body, new RoundedBoxGeometry(0.5, 0.07, 0.5, 2, 0.03), paintDark, 0, ROOF_Y + 0.2, -2.4);
    // ceiling liner + light strips
    add(body, new THREE.BoxGeometry(2.14, 0.03, 5.45), linerMat, 0, ROOF_Y - 0.06, -0.85, false);
    for (const x of [-0.45, 0.45]) add(body, new THREE.BoxGeometry(0.08, 0.02, 4.6), ceilingLight, x, ROOF_Y - 0.09, -1.15, false);
  }

  // ---- front cab wall with windshield ----------------------------------
  {
    const s = new THREE.Shape();
    s.moveTo(-HALF_W, SILL);
    s.lineTo(HALF_W, SILL);
    s.lineTo(HALF_W, ROOF_Y - 0.2);
    s.quadraticCurveTo(HALF_W, ROOF_Y, HALF_W - 0.2, ROOF_Y);
    s.lineTo(-HALF_W + 0.2, ROOF_Y);
    s.quadraticCurveTo(-HALF_W, ROOF_Y, -HALF_W, ROOF_Y - 0.2);
    s.closePath();
    s.holes.push(rrPath(new THREE.Path(), 0.06, 1.03, 1.58, 2.5, 0.09));
    s.holes.push(rrPath(new THREE.Path(), -1.03, -0.06, 1.58, 2.5, 0.09));
    const g = new THREE.ExtrudeGeometry(s, { depth: wallThickness, ...bevel });
    g.translate(0, 0, CAB_FRONT_Z - 0.03);
    add(body, g, paint);
    for (const x of [0.545, -0.545]) {
      const pane = add(body, new THREE.PlaneGeometry(0.97, 0.92), glass, x, 2.04, CAB_FRONT_Z + 0.03, false);
      pane.castShadow = false;
      pane.renderOrder = 2;
    }
    // sign band
    add(body, new RoundedBoxGeometry(2.22, 0.2, 0.08, 2, 0.02), black, 0, 2.64, CAB_FRONT_Z + 0.05);
    const signTex = busSignTexture();
    const sign = add(body, new THREE.PlaneGeometry(1.2, 0.17), trackM(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })), 0, 2.64, CAB_FRONT_Z + 0.095, false);
    sign.name = "sign";
    for (const sx of [-1, 1]) {
      const amber = add(body, new THREE.CylinderGeometry(0.065, 0.065, 0.05, seg(20)), amberFlash, sx * 0.98, 2.64, CAB_FRONT_Z + 0.1, false);
      amber.rotation.x = Math.PI / 2;
      const red = add(body, new THREE.CylinderGeometry(0.065, 0.065, 0.05, seg(20)), redFlash, sx * 0.82, 2.64, CAB_FRONT_Z + 0.1, false);
      red.rotation.x = Math.PI / 2;
    }
    // wipers
    for (const x of [0.58, -0.4]) {
      const w = add(body, new THREE.BoxGeometry(0.62, 0.018, 0.012), black, x, 1.7, CAB_FRONT_Z + 0.04, false);
      w.rotation.z = x > 0 ? 0.12 : 0.12;
      const arm = add(body, new THREE.BoxGeometry(0.01, 0.01, 0.01), steel, x, 1.64, CAB_FRONT_Z + 0.04, false);
      arm.scale.set(2, 8, 1);
    }
    // centre pillar trim
    add(body, new THREE.BoxGeometry(0.06, 0.95, 0.03), black, 0, 2.04, CAB_FRONT_Z + 0.045, false);
  }

  // ---- rear wall ---------------------------------------------------------
  {
    const s = new THREE.Shape();
    s.moveTo(-HALF_W, SILL);
    s.lineTo(HALF_W, SILL);
    s.lineTo(HALF_W, ROOF_Y - 0.2);
    s.quadraticCurveTo(HALF_W, ROOF_Y, HALF_W - 0.2, ROOF_Y);
    s.lineTo(-HALF_W + 0.2, ROOF_Y);
    s.quadraticCurveTo(-HALF_W, ROOF_Y, -HALF_W, ROOF_Y - 0.2);
    s.closePath();
    s.holes.push(rrPath(new THREE.Path(), -0.82, 0.82, 1.72, 2.4, 0.1));
    const g = new THREE.ExtrudeGeometry(s, { depth: wallThickness, ...bevel });
    g.translate(0, 0, REAR_Z - 0.04);
    add(body, g, paint);
    const pane = add(body, new THREE.PlaneGeometry(1.64, 0.68), glass, 0, 2.06, REAR_Z + 0.0, false);
    pane.rotation.y = Math.PI;
    pane.renderOrder = 2;
    // emergency door seams
    for (const x of [-0.8, 0.8]) add(body, new THREE.BoxGeometry(0.025, 1.7, 0.02), black, x, 1.4, REAR_Z - 0.06, false);
    add(body, new THREE.BoxGeometry(1.62, 0.025, 0.02), black, 0, 0.58, REAR_Z - 0.06, false);
    add(body, new RoundedBoxGeometry(0.28, 0.05, 0.04, 2, 0.015), chrome, 0.0, 1.35, REAR_Z - 0.07, false).rotation.z = Math.PI / 2;
    // rear sign
    add(body, new RoundedBoxGeometry(2.0, 0.19, 0.06, 2, 0.02), black, 0, 2.62, REAR_Z - 0.07);
    const rs = add(body, new THREE.PlaneGeometry(1.15, 0.16), trackM(new THREE.MeshStandardMaterial({ map: busSignTexture(), roughness: 0.5 })), 0, 2.62, REAR_Z - 0.102, false);
    rs.rotation.y = Math.PI;
    // rear roof warning lights
    for (const sx of [-1, 1]) {
      const a = add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.05, seg(18)), amberFlash, sx * 0.9, 2.62, REAR_Z - 0.1, false);
      a.rotation.x = Math.PI / 2;
      const r = add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.05, seg(18)), redFlash, sx * 0.74, 2.62, REAR_Z - 0.1, false);
      r.rotation.x = Math.PI / 2;
    }
    // tail lamps
    for (const sx of [-1, 1]) {
      add(body, new RoundedBoxGeometry(0.2, 0.46, 0.06, 2, 0.02), tailMat, sx * 1.05, 1.0, REAR_Z - 0.08, false);
      add(body, new RoundedBoxGeometry(0.18, 0.1, 0.06, 2, 0.02), amberMat, sx * 1.05, 1.34, REAR_Z - 0.08, false);
      add(body, new RoundedBoxGeometry(0.14, 0.09, 0.05, 2, 0.02), lensMat, sx * 0.93, 0.62, REAR_Z - 0.09, false);
    }
    // reversing / brake mat is tailMat (shared) - exposed below
    // rear bumper + plate
    add(body, new RoundedBoxGeometry(2.34, 0.3, 0.3, 3, 0.07), black, 0, 0.52, REAR_Z - 0.16);
    const plate = add(body, new THREE.PlaneGeometry(0.5, 0.19), trackM(new THREE.MeshStandardMaterial({ map: plateTexture("MH12 TK 2041"), roughness: 0.5 })), 0, 0.84, REAR_Z - 0.115, false);
    plate.rotation.y = Math.PI;
  }

  // ---- hood + fenders (conventional chassis cab) ------------------------
  {
    const hs = new THREE.Shape();
    hs.moveTo(1.9, 0.75);
    hs.lineTo(1.9, 1.5);
    hs.lineTo(2.15, 1.58);
    hs.lineTo(3.1, 1.56);
    hs.lineTo(3.5, 1.42);
    hs.lineTo(3.62, 1.25);
    hs.lineTo(3.62, 0.78);
    hs.closePath();
    const width = 1.4;
    const g = new THREE.ExtrudeGeometry(hs, { depth: width, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 4, curveSegments: 8 });
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    add(body, g, paint);
    // hood seam + louvres
    add(body, new THREE.BoxGeometry(0.012, 0.012, 1.45), black, 0, 1.585, 2.85, false);
    for (const sx of [-1, 1])
      for (let i = 0; i < 4; i++) add(body, new THREE.BoxGeometry(0.02, 0.2, 0.012), black, sx * 0.62, 1.38, 2.4 + i * 0.07, false);
    // fenders
    const fs = new THREE.Shape();
    fs.moveTo(1.97, 0.52);
    fs.absarc(FRONT_AXLE, 0.52, 0.65, Math.PI, 0, true);
    fs.lineTo(3.62, 0.56);
    fs.lineTo(3.62, 0.98);
    fs.quadraticCurveTo(3.58, 1.22, 3.3, 1.34);
    fs.lineTo(2.2, 1.4);
    fs.lineTo(1.95, 1.3);
    fs.lineTo(1.95, 0.52);
    for (const side of [1, -1]) {
      const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: seg(14) });
      fg.rotateY(-Math.PI / 2);
      fg.translate(side === 1 ? 1.2 : -0.84, 0, 0);
      add(body, fg, paint);
      const tor = add(body, new THREE.TorusGeometry(0.66, 0.03, 8, seg(24), Math.PI), rubber, side * 1.215, 0.52, FRONT_AXLE, false);
      tor.rotation.y = Math.PI / 2;
    }
    // under-hood dark chassis block
    add(body, new THREE.BoxGeometry(1.4, 0.3, 1.8), dark, 0, 0.55, 2.8, false);
    // grille
    add(body, new RoundedBoxGeometry(1.02, 0.6, 0.08, 2, 0.03), chrome, 0, 1.03, 3.67);
    add(body, new THREE.BoxGeometry(0.94, 0.52, 0.06), black, 0, 1.03, 3.7, false);
    for (let i = 0; i < 8; i++) add(body, new RoundedBoxGeometry(0.9, 0.028, 0.05, 2, 0.01), chrome, 0, 0.82 + i * 0.058, 3.725, false);
    const badge = add(body, new THREE.CylinderGeometry(0.05, 0.05, 0.02, seg(18)), chrome, 0, 1.37, 3.68, false);
    badge.rotation.x = Math.PI / 2;
    // headlights + indicators
    for (const sx of [-1, 1]) {
      const ring = add(body, new THREE.CylinderGeometry(0.17, 0.17, 0.07, seg(28)), chrome, sx * 0.98, 0.98, 3.6, false);
      ring.rotation.x = Math.PI / 2;
      const lens = add(body, new THREE.SphereGeometry(0.135, seg(24), seg(14), 0, Math.PI * 2, 0, Math.PI / 2), lensMat, sx * 0.98, 0.98, 3.635, false);
      lens.rotation.x = Math.PI / 2;
      lens.scale.set(1, 0.7, 1);
      headMatsRef.push(lensMat);
      add(body, new RoundedBoxGeometry(0.2, 0.09, 0.05, 2, 0.02), amberMat, sx * 1.1, 0.72, 3.56, false);
      add(body, new RoundedBoxGeometry(0.05, 0.09, 0.2, 2, 0.02), amberMat, sx * 1.22, 0.9, 3.3, false);
    }
    // front bumper + plate
    add(body, new RoundedBoxGeometry(2.36, 0.32, 0.34, 3, 0.08), black, 0, 0.56, 3.8);
    add(body, new RoundedBoxGeometry(2.0, 0.05, 0.05, 2, 0.02), chrome, 0, 0.7, 3.98, false);
    const fp = add(body, new THREE.PlaneGeometry(0.5, 0.19), trackM(new THREE.MeshStandardMaterial({ map: plateTexture("MH12 TK 2041"), roughness: 0.5 })), 0, 0.5, 3.975, false);
    fp.rotation.y = 0;
    // tow hooks
    for (const sx of [-1, 1]) add(body, new THREE.TorusGeometry(0.05, 0.015, 6, 12), steel, sx * 0.7, 0.42, 3.99, false);
  }

  // ---- body detailing: stripes, decals, door, mirrors, lights ----------
  const sideDecalSchool = decalTexture("SCHOOL BUS", "#111111", 1024, 160);
  const sideDecalBrand = decalTexture("TRACKIT  ·  ROUTE 12", "#222222", 1024, 120, "700 78px 'Big Shoulders Display', Impact, sans-serif", 6);
  const decalMat = trackM(new THREE.MeshStandardMaterial({ map: sideDecalSchool, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
  const brandMat = trackM(new THREE.MeshStandardMaterial({ map: sideDecalBrand, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (const side of [1, -1]) {
    const x = side * (HALF_W + 0.018);
    const zEnd = side === 1 ? 1.06 : 1.88;
    const len = zEnd - REAR_Z - 0.06;
    for (const y of [1.0, 1.4]) add(body, new THREE.BoxGeometry(0.014, 0.085, len), black, x, y, REAR_Z + 0.03 + len / 2, false);
    // school bus decal between the stripes
    const d = add(body, new THREE.PlaneGeometry(1.7, 0.27), decalMat, x + side * 0.004, 1.2, -1.55, false);
    d.rotation.y = side * (Math.PI / 2);
    const b = add(body, new THREE.PlaneGeometry(2.1, 0.2), brandMat, x + side * 0.004, 0.77, -1.25, false);
    b.rotation.y = side * (Math.PI / 2);
    // window glass (inset slightly)
    for (let i = 0; i < 5; i++) {
      const z0 = -3.35 + i * 0.89;
      const pane = add(body, new THREE.PlaneGeometry(0.8, 0.84), glass, side * (HALF_W - 0.035), 2.02, z0 + 0.38, false);
      pane.rotation.y = side * (Math.PI / 2);
      pane.renderOrder = 2;
      // frame rail
      add(body, new THREE.BoxGeometry(0.03, 0.03, 0.84), black, side * (HALF_W + 0.005), 1.6, z0 + 0.38, false);
      // window latch line
      add(body, new THREE.BoxGeometry(0.012, 0.012, 0.8), chrome, side * (HALF_W - 0.02), 2.02, z0 + 0.38, false);
    }
    // driver window / door glass
    if (side === -1) {
      const pane = add(body, new THREE.PlaneGeometry(0.8, 0.9), glass, -(HALF_W - 0.035), 1.98, 1.48, false);
      pane.rotation.y = -Math.PI / 2;
      pane.renderOrder = 2;
      add(body, new THREE.BoxGeometry(0.03, 0.03, 0.8), black, -(HALF_W + 0.005), 1.52, 1.48, false);
    }
    // wheel arch flare (rear)
    const tor = add(body, new THREE.TorusGeometry(0.74, 0.035, 8, seg(28), Math.PI), rubber, side * (HALF_W + 0.02), SILL, REAR_AXLE, false);
    tor.rotation.y = Math.PI / 2;
    // side marker lights
    for (const z of [-3.45, -0.2, 1.5]) {
      const m = add(body, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), amberMat, side * (HALF_W + 0.02), 0.62, z, false);
      m.rotation.z = Math.PI / 2;
    }
    const rm = add(body, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), redMat, side * (HALF_W + 0.02), 0.62, -3.5, false);
    rm.rotation.z = Math.PI / 2;
    // rocker / skirt
    add(body, new RoundedBoxGeometry(0.06, 0.12, 3.2, 2, 0.02), black, side * (HALF_W + 0.01), 0.55, 0.2 - 1.0, false);
  }

  // passenger door (door side) - multiple glass panels
  {
    const x = HALF_W - 0.03;
    const doorGroup = new THREE.Group();
    doorGroup.position.set(x, 0, 1.51);
    body.add(doorGroup);
    for (const zc of [-0.2, 0.2]) {
      for (const [y0, y1] of [
        [1.38, 2.58],
        [0.7, 1.3],
      ]) {
        const p = add(doorGroup, new THREE.PlaneGeometry(0.31, y1 - y0), glass, 0, (y0 + y1) / 2, zc, false);
        p.rotation.y = Math.PI / 2;
        p.renderOrder = 2;
        // black rubber frame
        const f = add(doorGroup, new THREE.BoxGeometry(0.02, y1 - y0 + 0.03, 0.34), rubber, -0.005, (y0 + y1) / 2, zc, false);
        f.scale.set(1, 1, 1);
      }
    }
    add(doorGroup, new THREE.BoxGeometry(0.03, 2.0, 0.03), black, 0.01, 1.6, 0, false);
    add(doorGroup, new THREE.BoxGeometry(0.03, 0.05, 0.78), paintDark, 0.012, 1.34, 0, false);
    const handle = add(doorGroup, new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), chrome, 0.07, 1.5, 0.43, false);
    handle.rotation.z = 0;
    // interior stair + step
    add(body, new THREE.BoxGeometry(0.5, 0.07, 0.8), dark, 0.9, 0.42, 1.5, false);
    add(body, new THREE.BoxGeometry(0.42, 0.06, 0.78), steel, HALF_W + 0.1, 0.33, 1.5);
    add(body, new THREE.BoxGeometry(0.45, 0.05, 0.8), dark, 0.9, 0.62, 1.5, false);
    // reader pad (RFID/BLE) beside the door
    add(body, new RoundedBoxGeometry(0.05, 0.2, 0.14, 2, 0.015), black, HALF_W + 0.02, 1.35, 1.96, false);
    const led = add(body, new THREE.BoxGeometry(0.01, 0.025, 0.07), trackM(new THREE.MeshStandardMaterial({ color: 0xffd21f, emissive: 0xffd21f, emissiveIntensity: 1.6 })), HALF_W + 0.048, 1.4, 1.96, false);
    led.name = "reader";
  }

  // mirrors (flat arm mirrors and round crossview mirrors)
  for (const sx of [-1, 1]) {
    const arm = add(body, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), black, sx * 1.35, 2.0, 2.28, false);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -0.4 * sx;
    arm.position.set(sx * 1.35, 2.0, 2.23);
    arm.rotation.set(0, 0, Math.PI / 2);
    arm.scale.set(1, 1, 1);
    const stem = add(body, new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), black, sx * 1.22, 1.9, 2.1, false);
    stem.rotation.x = 0.0;
    add(body, new RoundedBoxGeometry(0.1, 0.46, 0.18, 2, 0.02), black, sx * 1.55, 2.0, 2.25);
    add(body, new THREE.PlaneGeometry(0.15, 0.4), trackM(new THREE.MeshStandardMaterial({ color: 0xcfd8de, metalness: 1, roughness: 0.05 })), sx * 1.55, 2.0, 2.345, false);
    // crossview
    add(body, new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8), black, sx * 1.0, 1.78, 3.2, false);
    const cm = add(body, new THREE.SphereGeometry(0.1, seg(18), seg(10), 0, Math.PI * 2, 0, Math.PI / 2), black, sx * 1.0, 2.0, 3.2);
    cm.rotation.x = Math.PI / 2;
    const cmf = add(body, new THREE.CircleGeometry(0.085, seg(18)), trackM(new THREE.MeshStandardMaterial({ color: 0xd8e0e5, metalness: 1, roughness: 0.04 })), sx * 1.0, 2.0, 3.265, false);
    void cmf;
  }

  // ---- interior --------------------------------------------------------
  {
    add(body, new THREE.BoxGeometry(2.2, 0.05, 5.4), dark, 0, 0.6, -0.9, false);
    add(body, new THREE.BoxGeometry(0.5, 0.012, 5.2), seatAccent, 0, 0.635, -0.9, false); // aisle runner
    const seatBase = new RoundedBoxGeometry(0.82, 0.12, 0.5, 2, 0.03);
    const seatBack = new RoundedBoxGeometry(0.82, 0.78, 0.12, 2, 0.04);
    const posZ = [-3.0, -2.15, -1.3, -0.45, 0.4];
    const seatsN = posZ.length * 2;
    const bases = new THREE.InstancedMesh(track(seatBase), seatMat, seatsN);
    const backs = new THREE.InstancedMesh(track(seatBack), seatMat, seatsN);
    const m4 = new THREE.Matrix4();
    let i = 0;
    for (const z of posZ)
      for (const x of [-0.72, 0.72]) {
        m4.makeTranslation(x, 0.88, z);
        bases.setMatrixAt(i, m4);
        m4.makeTranslation(x, 1.3, z - 0.25);
        backs.setMatrixAt(i, m4);
        i++;
      }
    bases.count = i;
    backs.count = i;
    bases.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    bases.castShadow = backs.castShadow = true;
    body.add(bases, backs);
    // driver area
    add(body, new RoundedBoxGeometry(2.0, 0.34, 0.5, 3, 0.06), black, 0, 1.28, 1.72, false); // dashboard
    const wheel = add(body, new THREE.TorusGeometry(0.2, 0.025, 8, seg(24)), black, -0.5, 1.5, 1.45, false);
    wheel.rotation.x = Math.PI / 2 - 0.5;
    add(body, new RoundedBoxGeometry(0.5, 0.1, 0.5, 2, 0.03), seatMat, -0.5, 0.95, 0.9, false);
    add(body, new RoundedBoxGeometry(0.5, 0.78, 0.12, 2, 0.04), seatMat, -0.5, 1.35, 0.62, false);
  }

  // ---- chassis ------------------------------------------------------
  for (const x of [-0.45, 0.45]) add(body, new THREE.BoxGeometry(0.12, 0.14, 7.2), dark, x, 0.43, 0.0, false);
  add(body, new THREE.BoxGeometry(2.1, 0.04, 5.6), black, 0, SILL - 0.02, -0.8, false);
  add(body, new THREE.CylinderGeometry(0.22, 0.22, 0.9, 14), steel, 0.7, 0.36, -0.5, false).rotation.x = Math.PI / 2; // fuel tank
  add(body, new THREE.CylinderGeometry(0.06, 0.06, 1.8, 10), dark, -0.65, 0.34, -1.6, false).rotation.x = Math.PI / 2; // exhaust

  // ---- wheels ------------------------------------------------------
  const spins: THREE.Group[] = [];
  const frontPivots: THREE.Group[] = [];
  const tyreProfile: THREE.Vector2[] = [];
  const P = (r: number, a: number) => tyreProfile.push(new THREE.Vector2(r, a));
  P(0.32, -0.15); P(0.4, -0.155); P(0.48, -0.14); P(0.51, -0.105); P(0.52, -0.08);
  P(0.52, -0.045); P(0.512, -0.035); P(0.52, -0.025); P(0.52, 0.025); P(0.512, 0.035); P(0.52, 0.045);
  P(0.52, 0.08); P(0.51, 0.105); P(0.48, 0.14); P(0.4, 0.155); P(0.32, 0.15);
  const tyreGeo = track(new THREE.LatheGeometry(tyreProfile, seg(48)));
  tyreGeo.rotateZ(-Math.PI / 2);
  const rimBarrel = track(new THREE.CylinderGeometry(0.33, 0.33, 0.28, seg(32), 1, true));
  rimBarrel.rotateZ(-Math.PI / 2);
  const rimFace = track(new THREE.CylinderGeometry(0.31, 0.34, 0.05, seg(32)));
  rimFace.rotateZ(-Math.PI / 2);
  const hubCap = track(new THREE.CylinderGeometry(0.1, 0.13, 0.08, seg(24)));
  hubCap.rotateZ(-Math.PI / 2);
  const holeGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 12));
  holeGeo.rotateZ(-Math.PI / 2);
  const lugGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 6));
  lugGeo.rotateZ(-Math.PI / 2);
  const lugBlock = track(new THREE.BoxGeometry(0.2, 0.034, 0.07));
  const tyreMat = trackM(new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.88 }));
  const treadN = seg(40);

  const makeWheel = (side: number, isFront: boolean, axleZ: number) => {
    const holder = new THREE.Group(); // mirroring for right side
    holder.scale.x = side;
    const pivot = new THREE.Group(); // steering
    pivot.position.set(TRACK, WHEEL_R, axleZ);
    holder.add(pivot);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tyre = new THREE.Mesh(tyreGeo, tyreMat);
    tyre.castShadow = true;
    spin.add(tyre);
    const blocks = new THREE.InstancedMesh(lugBlock, tyreMat, treadN);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    for (let i = 0; i < treadN; i++) {
      const a = (i / treadN) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
      v.set(0, Math.cos(a) * 0.52, Math.sin(a) * 0.52);
      m.compose(v, q, new THREE.Vector3(1, 1, 1));
      blocks.setMatrixAt(i, m);
    }
    blocks.castShadow = true;
    spin.add(blocks);
    const barrel = new THREE.Mesh(rimBarrel, steel);
    spin.add(barrel);
    const face = new THREE.Mesh(rimFace, steel);
    face.position.x = 0.11;
    spin.add(face);
    const hub = new THREE.Mesh(hubCap, chrome);
    hub.position.x = 0.16;
    spin.add(hub);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const h = new THREE.Mesh(holeGeo, rubber);
      h.position.set(0.12, Math.cos(a) * 0.22, Math.sin(a) * 0.22);
      spin.add(h);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const l = new THREE.Mesh(lugGeo, chrome);
      l.position.set(0.15, Math.cos(a) * 0.14, Math.sin(a) * 0.14);
      spin.add(l);
    }
    spins.push(spin);
    if (isFront) frontPivots.push(pivot);
    root.add(holder);
  };
  for (const side of [1, -1]) {
    makeWheel(side, true, FRONT_AXLE);
    makeWheel(side, false, REAR_AXLE);
  }
  // axles
  for (const z of [FRONT_AXLE, REAR_AXLE]) {
    const ax = add(body, new THREE.CylinderGeometry(0.06, 0.06, 1.9, 10), dark, 0, WHEEL_R, z, false);
    ax.rotation.z = Math.PI / 2;
  }
  add(body, new THREE.SphereGeometry(0.2, 12, 10), steel, 0, WHEEL_R, REAR_AXLE, false);

  // ---- headlight beams ---------------------------------------------------
  const headlights: THREE.SpotLight[] = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.SpotLight(0xfff0d0, 0, 70, 0.5, 0.65, 1.6);
    sp.position.set(sx * 0.98, 0.98, 3.7);
    sp.target.position.set(sx * 1.4, 0, 22);
    root.add(sp, sp.target);
    headlights.push(sp);
  }

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.matrixAutoUpdate = true;
  });

  return {
    root,
    body,
    frontPivots,
    spins,
    headlights,
    headMats: [lensMat],
    redFlash,
    amberFlash,
    brakeMat: tailMat,
    doorLocal: new THREE.Vector3(HALF_W, 0, 1.5),
    wheelRadius: WHEEL_R,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => {
        for (const k of Object.keys(m)) {
          const v = (m as unknown as Record<string, unknown>)[k];
          if (v instanceof THREE.Texture) v.dispose();
        }
        m.dispose();
      });
    },
  };
}

const headMatsRef: THREE.MeshStandardMaterial[] = [];
