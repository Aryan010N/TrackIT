import * as THREE from "three";
import { buildBus, type BusRig } from "./bus";
import { buildRoad } from "./road";
import { buildEnvironment, type Environment } from "./environment";
import { buildSchool, type SchoolWorld } from "./school";
import { Overlays } from "./overlays3d";
import { Lighting } from "./lighting";
import { LANE_X, roadPath, type PathFrame } from "./path";
import { clamp, detectTier, disposeTree, qualityFor, type QualitySettings } from "./common";
import type { Sample } from "./timeline";

const AXLE_MID = 0.35; // axle midpoint offset in bus model space
const WHEELBASE = 4.5;

export class Engine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  q: QualitySettings;
  bus: BusRig;
  env: Environment;
  school: SchoolWorld;
  overlays: Overlays;
  lighting: Lighting;
  roadGroup: THREE.Group;
  private pr: number;
  private minPr = 0.8;
  private fpsAcc = 0;
  private fpsN = 0;
  private lowFor = 0;
  private w = 1;
  private h = 1;
  private s0: number;
  private fR: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  private fF: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  private fA: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  private fB: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 };
  private focus = new THREE.Vector3();
  private snap = new THREE.Vector3();
  private v = new THREE.Vector3();
  private look = new THREE.Vector3();
  private door = new THREE.Vector3();
  private disposed = false;

  /** Throws if WebGL is unavailable. */
  static async create(canvas: HTMLCanvasElement, startS: number): Promise<Engine> {
    try {
      await Promise.race([document.fonts.load("800 100px 'Big Shoulders Display'"), new Promise((r) => setTimeout(r, 1200))]);
    } catch {
      /* fonts are optional */
    }
    return new Engine(canvas, startS);
  }

  private constructor(canvas: HTMLCanvasElement, startS: number) {
    this.s0 = startS;
    this.q = qualityFor(detectTier());
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
    this.pr = Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x080a0c, 1);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.3, 1600);
    this.lighting = new Lighting(this.renderer, this.scene, this.q);

    this.roadGroup = buildRoad();
    this.env = buildEnvironment(this.q);
    this.school = buildSchool(this.env.facadeMat, this.q.density);
    this.bus = buildBus(this.q.busDetail);
    this.overlays = new Overlays(this.q);
    this.overlays.attachToBus(this.bus.body, this.bus.root);
    this.scene.add(this.roadGroup, this.env.group, this.school.group, this.overlays.group, this.bus.root);

    this.resize();
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Places the bus on the road for a given distance, returns heading info. */
  private placeBus(s: number) {
    const fR = roadPath.frame(s - WHEELBASE / 2, LANE_X, this.fR);
    const fF = roadPath.frame(s + WHEELBASE / 2, LANE_X, this.fF);
    const dx = fF.x - fR.x;
    const dz = fF.z - fR.z;
    const len = Math.hypot(dx, dz) || 1;
    const yaw = Math.atan2(dx, dz);
    const mx = (fR.x + fF.x) / 2 - (dx / len) * AXLE_MID;
    const mz = (fR.z + fF.z) / 2 - (dz / len) * AXLE_MID;
    this.bus.root.position.set(mx, 0, mz);
    this.bus.root.rotation.set(0, yaw, 0);
    return yaw;
  }

  render(sm: Sample, time: number, dt: number, reduced: boolean) {
    if (this.disposed) return;
    const bus = this.bus;
    const s = sm.s;
    const yaw = this.placeBus(s);

    // steering from road curvature
    const a = roadPath.frame(s - 5, LANE_X, this.fA);
    const b = roadPath.frame(s + 5, LANE_X, this.fB);
    let dpsi = b.yaw - a.yaw;
    while (dpsi > Math.PI) dpsi -= Math.PI * 2;
    while (dpsi < -Math.PI) dpsi += Math.PI * 2;
    const kappa = dpsi / 10;
    const steer = clamp(Math.atan(WHEELBASE * kappa) * 4, -0.5, 0.5);
    bus.frontPivots.forEach((p, i) => (p.rotation.y = steer * (i === 0 ? 1 : -1)));

    // wheel spin from distance travelled
    const ang = (s - this.s0) / bus.wheelRadius;
    bus.spins.forEach((sp) => (sp.rotation.x = ang));

    // suspension: bob, pitch (accel), roll (cornering)
    const sp = sm.speed01;
    const bob = reduced ? 0 : Math.sin(s * 2.3) * 0.007 * sp + Math.sin(time * 11) * 0.0025 * sp;
    bus.body.position.y = bob;
    bus.body.rotation.x = -sm.accel * 0.03 + (reduced ? 0 : Math.sin(s * 1.3) * 0.002 * sp);
    bus.body.rotation.z = steer * sp * 0.08;

    // lights
    const head = this.lighting.state.head;
    bus.headlights.forEach((l) => (l.intensity = 2600 * head));
    bus.headMats.forEach((m) => (m.emissiveIntensity = 0.6 + 2.2 * head));
    bus.brakeMat.emissiveIntensity = sm.accel < -0.03 || sp < 0.03 ? 2.4 : 0.9;
    const blink = reduced ? 1 : Math.sin(time * 6) > 0 ? 1 : 0;
    bus.amberFlash.emissiveIntensity = 0.5 + sm.flashAmt * (blink ? 4 : 0.2);
    bus.redFlash.emissiveIntensity = 0.4 + sm.flashAmt * (blink ? 0.2 : 4.5);

    // kids at the stop
    bus.root.updateMatrixWorld(true);
    this.door.copy(bus.doorLocal).add(this.v.set(0.12, 0.4, 0));
    bus.root.localToWorld(this.door);
    this.school.updateKids(sm.kid, this.door, time);

    // environment mood
    this.focus.copy(bus.root.position);
    this.snap.set(Math.round(this.focus.x / 3) * 3, 0, Math.round(this.focus.z / 3) * 3);
    this.lighting.update(this.renderer, this.scene, sm.mood, this.snap, this.camera.position);
    this.env.setLamp(this.lighting.state.lamp);
    this.school.setGlow(this.lighting.state.lamp);

    // camera - orbit around the bus (bus-local frame)
    const aspect = this.w / this.h;
    const k = aspect < 1 ? 1 - aspect : 0;
    const rMul = 1 + k * 1.25;
    const fovMul = 1 + k * 1.35;
    const portrait = aspect < 0.9;
    const R = sm.R * rMul;
    const H = sm.H * (aspect < 1 ? 1 + k * 0.6 : 1);
    const drift = reduced ? 0 : 1;
    const th = sm.th + Math.sin(time * 0.31) * 0.012 * drift;
    this.v.set(Math.sin(th) * R, H + Math.sin(time * 0.43) * 0.04 * drift, Math.cos(th) * R);
    this.v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(bus.root.position);
    this.camera.position.copy(this.v);
    this.look.set(sm.tx, sm.ty, sm.tz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(bus.root.position);
    this.camera.lookAt(this.look);
    this.camera.fov = Math.min(82, sm.fov * fovMul);
    const sx = portrait ? 0 : sm.sx;
    const sy = portrait ? 0.3 : sm.sy;
    this.camera.setViewOffset(this.w, this.h, -sx * this.w, sy * this.h, this.w, this.h);
    this.camera.updateProjectionMatrix();

    this.overlays.update(sm, s, time, this.camera, bus.root.position, reduced);

    this.renderer.render(this.scene, this.camera);

    // adaptive resolution
    if (dt > 0 && dt < 0.5) {
      this.fpsAcc += dt;
      this.fpsN++;
      if (this.fpsAcc > 1.5) {
        const avg = this.fpsAcc / this.fpsN;
        if (avg > 1 / 40) this.lowFor++;
        else this.lowFor = Math.max(0, this.lowFor - 1);
        if (this.lowFor >= 2 && this.pr > this.minPr) {
          this.pr = Math.max(this.minPr, this.pr - 0.2);
          this.renderer.setPixelRatio(this.pr);
          this.renderer.setSize(this.w, this.h, false);
          this.lowFor = 0;
        }
        this.fpsAcc = 0;
        this.fpsN = 0;
      }
    }
  }

  dispose() {
    this.disposed = true;
    this.bus.dispose();
    this.overlays.dispose();
    this.lighting.dispose();
    disposeTree(this.roadGroup);
    disposeTree(this.env.group);
    disposeTree(this.school.group);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
