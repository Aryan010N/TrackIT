import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LANDMARKS, LANE_X, ROAD_HALF, roadPath } from "./path";
import { canvasTexture, schoolBoardTexture, signTexture, softDotTexture } from "./textures";
import { facadeBox, plainGeo } from "./environment";
import { sweep } from "./road";
import { mulberry32 } from "./common";

export interface Kid {
  group: THREE.Group;
  legs: THREE.Mesh[];
  start: THREE.Vector3;
  index: number;
}

export interface SchoolWorld {
  group: THREE.Group;
  kids: Kid[];
  setGlow(k: number): void;
  updateKids(kid: number, door: THREE.Vector3, time: number): void;
}

function flagTexture() {
  return canvasTexture(192, 128, (ctx, w, h) => {
    ctx.fillStyle = "#ff9933";
    ctx.fillRect(0, 0, w, h / 3);
    ctx.fillStyle = "#f5f5f2";
    ctx.fillRect(0, h / 3, w, h / 3);
    ctx.fillStyle = "#138808";
    ctx.fillRect(0, (h * 2) / 3, w, h / 3);
    ctx.strokeStyle = "#1d3b9c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 14, 0, 7);
    ctx.stroke();
  });
}

export function buildSchool(facadeMat: THREE.MeshStandardMaterial, density: number): SchoolWorld {
  const group = new THREE.Group();
  group.name = "school";
  const f = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.5, metalness: 0.6 });
  const yellowGlow = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd21f, emissiveIntensity: 2.2 });
  const yellowPaint = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.6 });

  // ---------------- gate -------------------------------------------------------
  {
    roadPath.frame(LANDMARKS.gate, 0, f);
    const yaw = f.yaw;
    const gate = new THREE.Group();
    gate.position.set(f.x, 0, f.z);
    gate.rotation.y = yaw;
    group.add(gate);
    // local: +x = left, +z = forward
    for (const side of [1, -1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 1.5), stone);
      p.position.set(side * 7.2, 2.6, 0);
      p.castShadow = p.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.8), yellowPaint);
      cap.position.set(side * 7.2, 5.35, 0);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), yellowGlow);
      lamp.position.set(side * 7.2, 5.85, 0);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.25, 1.56), yellowPaint);
      band.position.set(side * 7.2, 1.2, 0);
      gate.add(p, cap, lamp, band);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.6, 0.9), stone);
    beam.position.set(0, 5.1, 0);
    beam.castShadow = true;
    gate.add(beam);
    const boardTex = schoolBoardTexture();
    for (const dir of [1, -1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 2.55), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.5, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 0.55 }));
      b.position.set(0, 6.5, dir * 0.46);
      b.rotation.y = dir === 1 ? 0 : Math.PI;
      gate.add(b);
    }
    // board frame legs
    for (const x of [-4.8, 4.8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), dark);
      leg.position.set(x, 5.75, 0);
      gate.add(leg);
    }
    // retracted sliding gate leaves
    for (const side of [1, -1]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 5), dark);
      leaf.position.set(side * 8.3, 1.2, 2.8);
      gate.add(leaf);
    }
  }

  // ---------------- compound walls (instanced) ----------------------------
  {
    const segs: { x: number; z: number; yaw: number }[] = [];
    for (let s = 786; s < roadPath.length - 1; s += 6) {
      for (const side of [-1]) {
        if (Math.abs(s - LANDMARKS.gate) < 5) continue;
        roadPath.frame(s, side * (ROAD_HALF + 4.6), f);
        segs.push({ x: f.x, z: f.z, yaw: f.yaw });
      }
    }
    const wallGeo = mergeGeometries([new THREE.BoxGeometry(0.35, 1.7, 6).translate(0, 0.85, 0), new THREE.BoxGeometry(0.4, 0.22, 6.05).translate(0, 1.7, 0), new THREE.BoxGeometry(0.5, 2.1, 0.5).translate(0, 1.05, 3)])!;
    const walls = new THREE.InstancedMesh(wallGeo, new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.85 }), segs.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    segs.forEach((s, i) => {
      q.setFromEuler(new THREE.Euler(0, s.yaw, 0));
      m.compose(new THREE.Vector3(s.x, 0, s.z), q, new THREE.Vector3(1, 1, 1));
      walls.setMatrixAt(i, m);
    });
    walls.castShadow = walls.receiveShadow = true;
    group.add(walls);
  }

  // ---------------- plaza + main building -----------------------------------
  const paver = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9, side: THREE.DoubleSide });
  const plaza = new THREE.Mesh(sweep(790, roadPath.length, 4, [[ROAD_HALF + 0.5, 0.18], [ROAD_HALF + 36, 0.18]], 4), paver);
  plaza.receiveShadow = true;
  group.add(plaza);

  const building = new THREE.Group();
  {
    const lat = ROAD_HALF + 36;
    roadPath.frame(LANDMARKS.schoolX, lat, f);
    building.position.set(f.x, 0.17, f.z);
    building.rotation.y = f.yaw; // local +x = left (away from road), -x faces road
    group.add(building);
    const W = 74;
    const geos: THREE.BufferGeometry[] = [];
    const add = (g: THREE.BufferGeometry, x: number, y: number, z: number) => {
      const ng = g.index ? g.toNonIndexed() : g;
      ng.translate(x, y, z);
      geos.push(ng);
    };
    // building main block: footprint along local z (parallel to road), facade toward -x
    const main = facadeBox(18, 11, W, 0xcdbfa4);
    main.rotateY(0);
    add(main, 12, 0, 0);
    const wingA = facadeBox(16, 8, 20, 0xc4b496);
    add(wingA, -2, 0, W / 2 - 4);
    const wingB = facadeBox(16, 8, 20, 0xc4b496);
    add(wingB, -2, 0, -W / 2 + 4);
    // central tower
    const tower = facadeBox(9, 18, 9, 0xd4c7ac);
    add(tower, 1.5, 0, 0);
    add(plainGeo(new THREE.ConeGeometry(7, 4.6, 4).rotateY(Math.PI / 4).translate(0, 18 + 2.3, 0), 0x6b2e22), 1.5, 0, 0);
    // roof trim yellow
    add(plainGeo(new THREE.BoxGeometry(18.6, 0.5, W + 0.6).translate(0, 11.25, 0), 0xf2b705), 12, 0, 0);
    // porch roof, columns and steps
    add(plainGeo(new THREE.BoxGeometry(6, 0.7, 20), 0xe6dcc6).translate(0, 5.6, 0), -4, 0, 0);
    for (let i = 0; i < 6; i++) add(plainGeo(new THREE.CylinderGeometry(0.42, 0.46, 5.5, 14).translate(0, 2.75, 0), 0xefe7d4), -6.2, 0, -8.5 + i * 3.4);
    add(plainGeo(new THREE.BoxGeometry(6.4, 0.3, 22), 0xbbb2a0).translate(0, 0.15, 0), -4, 0, 0);
    // hedges
    for (const z of [-26, -16, 16, 26]) add(plainGeo(new THREE.BoxGeometry(2.2, 1.0, 9), 0x20371f).translate(0, 0.5, 0), -4.5, 0, z);
    const mesh = new THREE.Mesh(mergeGeometries(geos, false)!, facadeMat);
    mesh.castShadow = mesh.receiveShadow = true;
    building.add(mesh);
    // lit entrance glow
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: softDotTexture(), color: 0xffcf6a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(-3.4, 2.6, 0);
    glow.rotation.y = -Math.PI / 2;
    glow.name = "entranceGlow";
    building.add(glow);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 6), yellowGlow);
    door.position.set(-2.9, 1.8, 0);
    building.add(door);
    // flag
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 13, 8), new THREE.MeshStandardMaterial({ color: 0xcfd4d8, metalness: 0.9, roughness: 0.3 }));
    pole.position.set(-14, 6.5, -20);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(-14, 11.8, -18.5);
    flag.rotation.y = Math.PI / 2;
    building.add(pole, flag);
  }

  // ---------------- bus shelter + stop pole ----------------------------------
  {
    const s0 = LANDMARKS.busStop + 3.6;
    roadPath.frame(s0, ROAD_HALF + 2.4, f);
    const sh = new THREE.Group();
    sh.position.set(f.x, 0.16, f.z);
    sh.rotation.y = f.yaw;
    group.add(sh);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 3.8), dark);
    roof.position.set(0, 2.5, 0);
    const roofY = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 3.85), yellowPaint);
    roofY.position.set(0, 2.57, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 3.6), new THREE.MeshStandardMaterial({ color: 0x0c1317, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2 }));
    back.position.set(0.9, 1.25, 0);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 3.0), yellowPaint);
    bench.position.set(0.6, 0.55, 0);
    sh.add(roof, roofY, back, bench);
    for (const z of [-1.8, 1.8]) for (const x of [-0.9, 0.9]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 0.08), dark);
      p.position.set(x, 1.25, z);
      sh.add(p);
    }
    roof.castShadow = roofY.castShadow = true;
    // stop pole + plate
    const pf = roadPath.frame(LANDMARKS.busStop - 2, ROAD_HALF + 1.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), dark);
    pole.position.set(pf.x, 1.6, pf.z);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshStandardMaterial({ map: signTexture({ title: "STOP", sub: "SCHOOL BUS", bg: "#ffd21f", fg: "#101010" }), side: THREE.DoubleSide, roughness: 0.4 }));
    plate.position.set(pf.x, 3.0, pf.z);
    plate.rotation.y = pf.yaw + Math.PI;
    group.add(pole, plate);
  }

  // ---------------- kids waiting at the stop ----------------------------------
  const kids: Kid[] = [];
  {
    const rnd = mulberry32(55);
    const skin = [0xc68a5e, 0xa8673f, 0xd9a273, 0x8d5a36];
    const bag = [0xffd21f, 0xf04444, 0x2f6fe0, 0x35c27a];
    const total = Math.max(3, Math.round(4 * Math.min(1, density + 0.3)));
    const shirt = new THREE.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.9 });
    const trouser = new THREE.MeshStandardMaterial({ color: 0x1c2744, roughness: 0.9 });
    const bodyGeo = new THREE.CapsuleGeometry(0.15, 0.36, 4, 10);
    const headGeo = new THREE.SphereGeometry(0.115, 14, 12);
    const legGeo = new THREE.CapsuleGeometry(0.055, 0.42, 3, 8).translate(0, -0.26, 0);
    const bagGeo = new THREE.BoxGeometry(0.28, 0.36, 0.14);
    for (let i = 0; i < total; i++) {
      const g = new THREE.Group();
      const scale = 0.82 + rnd() * 0.22;
      const body = new THREE.Mesh(bodyGeo, shirt);
      body.position.y = 0.95;
      const head = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: skin[i % skin.length], roughness: 0.7 }));
      head.position.y = 1.33;
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.8), new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.9 }));
      hair.position.y = 1.35;
      const pack = new THREE.Mesh(bagGeo, new THREE.MeshStandardMaterial({ color: bag[i % bag.length], roughness: 0.7 }));
      pack.position.set(0, 1.0, -0.17);
      const legs: THREE.Mesh[] = [];
      for (const x of [-0.07, 0.07]) {
        const l = new THREE.Mesh(legGeo, trouser);
        l.position.set(x, 0.72, 0);
        g.add(l);
        legs.push(l);
      }
      g.add(body, head, hair, pack);
      g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : 0));
      g.scale.setScalar(scale);
      // queue at the kerb in front of the shelter
      const qf = roadPath.frame(LANDMARKS.busStop + 1.25 + (i - 1) * 0.72, ROAD_HALF + 1.7 + (i % 2) * 0.4);
      const start = new THREE.Vector3(qf.x, 0.16, qf.z);
      g.position.copy(start);
      g.rotation.y = qf.yaw - Math.PI / 2 + 0.3 * i;
      group.add(g);
      kids.push({ group: g, legs, start, index: i });
    }
  }

  // ---------------- animation hooks -------------------------------------------
  const tmp = new THREE.Vector3();
  const entrance = building.getObjectByName("entranceGlow") as THREE.Mesh;
  return {
    group,
    kids,
    setGlow(k: number) {
      yellowGlow.emissiveIntensity = 0.6 + 2.6 * k;
      (entrance.material as THREE.MeshBasicMaterial).opacity = 0.55 * k;
    },
    updateKids(kid: number, door: THREE.Vector3, time: number) {
      const n = kids.length;
      kids.forEach((k, i) => {
        const t = Math.min(1, Math.max(0, (kid * (1 + 0.28 * (n - 1)) - i * 0.28) / 1));
        const e = t * t * (3 - 2 * t);
        tmp.copy(k.start).lerp(door, e);
        k.group.position.set(tmp.x, k.start.y * (1 - e) + door.y * e, tmp.z);
        const walking = t > 0.001 && t < 0.999;
        if (walking) {
          const dx = door.x - k.start.x;
          const dz = door.z - k.start.z;
          k.group.rotation.y = Math.atan2(dx, dz);
        }
        const sw = walking ? Math.sin(time * 9 + i) * 0.6 : 0;
        k.legs[0].rotation.x = sw;
        k.legs[1].rotation.x = -sw;
        k.group.position.y += walking ? Math.abs(Math.sin(time * 9 + i)) * 0.03 : 0;
        const sc = (0.82 + 0.05 * i) * (t >= 0.999 ? 0 : 1);
        k.group.scale.setScalar(Math.max(0.0001, sc));
        k.group.visible = sc > 0.001;
      });
    },
  };
}

export const LANE_CENTER = LANE_X;
