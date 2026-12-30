import * as THREE from "three";
import { LANDMARKS, LANE_X, ROAD_HALF, roadPath } from "./path";
import { sweep } from "./road";
import { blobShadowTexture, softDotTexture } from "./textures";
import { mulberry32, type QualitySettings } from "./common";
import type { Sample } from "./timeline";

/** Digital layers: glowing route, location pins, geofences, fleet grid, scan rings, ambient dust. */

const routeVert = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const routeFrag = /* glsl */ `
varying vec2 vUv;
uniform float uTime, uS0, uS1, uAlpha, uBusS;
void main(){
  float s = vUv.y;
  float across = abs(vUv.x - 0.5) * 2.0;
  float core = smoothstep(0.42, 0.0, across);
  float glow = smoothstep(1.0, 0.0, across) * 0.5;
  float reveal = 1.0 - smoothstep(uS1 - 16.0, uS1, s);
  float start = smoothstep(uS0, uS0 + 18.0, s);
  float flow = 0.62 + 0.38 * smoothstep(0.3, 0.7, abs(fract((s - uTime * 7.0) / 9.0) - 0.5) * 2.0);
  float passed = mix(0.35, 1.0, smoothstep(uBusS - 2.0, uBusS + 2.0, s));
  float a = (core * 0.95 + glow) * flow * reveal * start * passed * uAlpha;
  vec3 col = vec3(1.0, 0.82, 0.12) * (0.8 + core * 1.4);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const gridVert = /* glsl */ `
varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const gridFrag = /* glsl */ `
varying vec3 vW;
uniform vec3 uCenter;
uniform float uAlpha;
float line(float v, float w){ float d = abs(fract(v - 0.5) - 0.5) / fwidth(v); return 1.0 - clamp(d / w, 0.0, 1.0); }
void main(){
  vec2 p = vW.xz;
  float g1 = max(line(p.x / 10.0, 1.0), line(p.y / 10.0, 1.0));
  float g2 = max(line(p.x / 50.0, 1.6), line(p.y / 50.0, 1.6));
  float m = clamp(g1 * 0.35 + g2 * 0.9, 0.0, 1.0);
  float d = distance(p, uCenter.xz);
  float fade = 1.0 - smoothstep(60.0, 190.0, d);
  float a = (0.34 + m * 0.7) * fade * uAlpha;
  vec3 col = mix(vec3(0.02, 0.025, 0.03), vec3(1.0, 0.82, 0.12), m);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface PinItem {
  group: THREE.Group;
  head: THREE.Mesh;
  ring: THREE.Mesh;
  base: number;
}

export class Overlays {
  group = new THREE.Group();
  routeMat: THREE.ShaderMaterial;
  gridMat: THREE.ShaderMaterial;
  grid: THREE.Mesh;
  pins: PinItem[] = [];
  geo: THREE.Mesh[] = [];
  geoMats: THREE.MeshBasicMaterial[] = [];
  fleet: THREE.Group[] = [];
  fleetMats: THREE.MeshBasicMaterial[] = [];
  dust: THREE.Points;
  dustMat: THREE.PointsMaterial;
  scan: THREE.Group;
  scanMats: THREE.MeshBasicMaterial[] = [];
  blob: THREE.Mesh;
  private _v = new THREE.Vector3();

  constructor(q: QualitySettings) {
    const L = roadPath.length;
    // ---- route ribbon
    this.routeMat = new THREE.ShaderMaterial({
      vertexShader: routeVert,
      fragmentShader: routeFrag,
      uniforms: { uTime: { value: 0 }, uS0: { value: 0 }, uS1: { value: 0 }, uAlpha: { value: 0 }, uBusS: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    });
    const route = new THREE.Mesh(sweep(0, L, 2, [[LANE_X - 0.75, 0.045], [LANE_X + 0.75, 0.045]], 1), this.routeMat);
    route.frustumCulled = false;
    route.renderOrder = 3;
    this.group.add(route);

    // ---- pins
    const pinMat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false });
    const stops: [number, number][] = [
      [262, 0xffd21f],
      [LANDMARKS.busStop, 0xffd21f],
      [640, 0xffd21f],
      [LANDMARKS.schoolStop + 12, 0xf5f5f2],
    ];
    for (const [s, c] of stops) this.pins.push(this.makePin(s, ROAD_HALF + 2.2, c));

    // ---- geofences
    for (const s of [LANDMARKS.busStop, LANDMARKS.schoolStop]) {
      const f = roadPath.frame(s, 4);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const discMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(19.5, 20, 96).rotateX(-Math.PI / 2), ringMat);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(20, 64).rotateX(-Math.PI / 2), discMat);
      ring.position.set(f.x, 0.24, f.z);
      disc.position.set(f.x, 0.23, f.z);
      ring.renderOrder = disc.renderOrder = 2;
      this.group.add(ring, disc);
      this.geo.push(ring, disc);
      this.geoMats.push(ringMat, discMat);
    }

    // ---- digital grid
    this.gridMat = new THREE.ShaderMaterial({
      vertexShader: gridVert,
      fragmentShader: gridFrag,
      uniforms: { uCenter: { value: new THREE.Vector3() }, uAlpha: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), this.gridMat);
    this.grid.position.y = 0.32;
    this.grid.renderOrder = 4;
    this.grid.frustumCulled = false;
    this.group.add(this.grid);

    // ---- ghost fleet (other vendors)
    const vendors = [0xf5f5f2, 0xffd21f, 0xff8a1f, 0x7fc8ff];
    const fleetAt: [number, number][] = [[352, -LANE_X], [380, LANE_X], [455, -LANE_X], [478, LANE_X], [505, -LANE_X], [560, LANE_X], [598, -LANE_X], [620, LANE_X]];
    fleetAt.forEach(([s, lat], i) => {
      const f = roadPath.frame(s, lat);
      const g = new THREE.Group();
      g.position.set(f.x, 0, f.z);
      g.rotation.y = lat < 0 ? f.yaw + Math.PI : f.yaw;
      const mat = new THREE.MeshBasicMaterial({ color: vendors[i % vendors.length], transparent: true, opacity: 0, depthWrite: false });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.6, 7.4), mat);
      body.position.y = 1.5;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 1.6), mat);
      cab.position.set(0, 0.9, 4.4);
      g.add(body, cab);
      g.visible = false;
      this.group.add(g);
      this.fleet.push(g);
      this.fleetMats.push(mat);
      const pin = this.makePin(s, lat, vendors[i % vendors.length], 0.5);
      pin.group.userData.fleet = true;
      this.pins.push(pin);
    });

    // ---- RFID / BLE scan rings (child of the bus body)
    this.scan = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateY(Math.PI / 2), m);
      this.scan.add(r);
      this.scanMats.push(m);
    }
    this.scan.position.set(1.35, 1.4, 1.95);

    // ---- ambient dust / fireflies (world-fixed so it parallaxes)
    const rnd = mulberry32(404);
    const n = q.particles * 3;
    const pos = new Float32Array(n * 3);
    const f = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
    for (let i = 0; i < n; i++) {
      roadPath.frame(rnd() * L, (rnd() - 0.5) * 36, f);
      pos[i * 3] = f.x;
      pos[i * 3 + 1] = 0.5 + rnd() * 14;
      pos[i * 3 + 2] = f.z;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.dustMat = new THREE.PointsMaterial({ map: softDotTexture(), color: 0xffe7a8, size: 0.35, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    this.dust = new THREE.Points(dg, this.dustMat);
    this.dust.frustumCulled = false;
    this.group.add(this.dust);

    // ---- contact shadow
    const blobMat = new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 9.2).rotateX(-Math.PI / 2), blobMat);
    this.blob.position.set(0, 0.02, 0.2);
    void pinMat;
  }

  private makePin(s: number, lat: number, color: number, scale = 1): PinItem {
    const f = roadPath.frame(s, lat);
    const g = new THREE.Group();
    g.position.set(f.x, 0, f.z);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), mat);
    head.position.y = 4.2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 20).rotateX(Math.PI), mat);
    tip.position.y = 3.2;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0x080a0c, transparent: true, opacity: 0 }));
    dot.position.set(0, 4.2, 0.55);
    const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 48).rotateX(-Math.PI / 2), ringMat);
    ring.position.y = 0.3;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 6), mat);
    stem.position.y = 1.6;
    g.add(head, tip, ring, stem, dot);
    g.scale.setScalar(scale);
    g.visible = false;
    this.group.add(g);
    return { group: g, head, ring, base: scale };
  }

  attachToBus(body: THREE.Object3D, root: THREE.Object3D) {
    body.add(this.scan);
    root.add(this.blob);
  }

  update(sm: Sample, busS: number, time: number, cam: THREE.Camera, focus: THREE.Vector3, reduced: boolean) {
    const L = roadPath.length;
    this.routeMat.uniforms.uTime.value = reduced ? 0 : time;
    this.routeMat.uniforms.uS0.value = busS - 60;
    this.routeMat.uniforms.uS1.value = Math.min(L, busS + sm.routeReach);
    this.routeMat.uniforms.uBusS.value = busS;
    this.routeMat.uniforms.uAlpha.value = sm.routeAlpha;

    // pins
    const showPins = sm.pinsAlpha > 0.01;
    for (const p of this.pins) {
      const isFleet = p.group.userData.fleet === true;
      const a = isFleet ? sm.gridAlpha : sm.pinsAlpha;
      p.group.visible = a > 0.01 && showPins !== undefined;
      if (!p.group.visible) continue;
      const d = cam.position.distanceTo(p.group.position);
      const sc = p.base * Math.min(7, Math.max(0.55, d / 36));
      p.group.scale.setScalar(sc);
      p.group.position.y = Math.sin(time * 2 + p.group.position.x) * 0.15 * sc * (reduced ? 0 : 1);
      p.group.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && "opacity" in m && o !== p.ring) m.opacity = a * (o === p.head ? 1 : 0.9);
      });
      const pulse = reduced ? 0.5 : (time * 0.8 + p.group.position.z * 0.01) % 1;
      p.ring.scale.setScalar(1 + pulse * 3);
      (p.ring.material as THREE.MeshBasicMaterial).opacity = a * (1 - pulse) * 0.9;
      p.ring.position.y = 0.3 - p.group.position.y;
    }

    // geofences
    this.geoMats.forEach((m, i) => (m.opacity = sm.geoAlpha * (i % 2 === 0 ? 0.55 : 0.07)));
    this.geo.forEach((m) => (m.visible = sm.geoAlpha > 0.01));

    // grid
    this.gridMat.uniforms.uAlpha.value = sm.gridAlpha;
    this.grid.visible = sm.gridAlpha > 0.01;
    this.gridMat.uniforms.uCenter.value.copy(focus);
    this.grid.position.x = focus.x;
    this.grid.position.z = focus.z;
    this.fleet.forEach((g, i) => {
      g.visible = sm.gridAlpha > 0.01;
      this.fleetMats[i].opacity = 0.55 * sm.gridAlpha;
    });

    // scan
    const on = sm.scanAlpha > 0.01;
    this.scan.visible = on;
    if (on) {
      this.scanMats.forEach((m, i) => {
        const ph = reduced ? 0.4 : (time * 0.7 + i / 3) % 1;
        const sc = 0.2 + ph * 1.1;
        const r = this.scan.children[i];
        r.scale.setScalar(sc);
        m.opacity = sm.scanAlpha * (1 - ph) * 0.9;
      });
    }

    // dust
    this.dustMat.opacity = reduced ? 0.25 : 0.4 + Math.sin(time * 0.7) * 0.1;
    void this._v;
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
    });
  }
}
