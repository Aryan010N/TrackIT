import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { QualitySettings } from "./common";

/** Cinematic "moods" interpolated by the timeline's mood index. */
interface Mood {
  sunColor: number;
  sunI: number;
  sunDir: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  envI: number;
  exposure: number;
  fog: number;
  fogD: number;
  skyTop: number;
  skyHorizon: number;
  lamp: number;
  head: number;
}

const MOODS: Mood[] = [
  // 0 - dawn gold (hero)
  { sunColor: 0xffb870, sunI: 4.4, sunDir: [-0.7, 0.34, 0.5], hemiSky: 0x7f93b0, hemiGround: 0x2a2620, hemiI: 0.75, envI: 0.65, exposure: 0.9, fog: 0x2b2c2e, fogD: 0.0042, skyTop: 0x0c1118, skyHorizon: 0xc98a4a, lamp: 0.7, head: 1.0 },
  // 1 - clear morning blue
  { sunColor: 0xfff0d6, sunI: 4.8, sunDir: [-0.55, 0.6, 0.45], hemiSky: 0x9bb4d4, hemiGround: 0x2d2f2c, hemiI: 0.9, envI: 0.8, exposure: 0.95, fog: 0x3a4650, fogD: 0.0036, skyTop: 0x16202c, skyHorizon: 0x7c93a8, lamp: 0.25, head: 0.7 },
  // 2 - cool control-room dusk
  { sunColor: 0xcfe0ff, sunI: 2.6, sunDir: [0.4, 0.7, -0.3], hemiSky: 0x6f86a8, hemiGround: 0x1c1f22, hemiI: 0.8, envI: 0.6, exposure: 0.95, fog: 0x1b2229, fogD: 0.0032, skyTop: 0x070a0e, skyHorizon: 0x3a4a5c, lamp: 0.9, head: 1.0 },
  // 3 - amber evening
  { sunColor: 0xffa24a, sunI: 4.2, sunDir: [0.65, 0.28, 0.55], hemiSky: 0x7d7aa0, hemiGround: 0x2b231c, hemiI: 0.75, envI: 0.6, exposure: 0.92, fog: 0x2b2420, fogD: 0.0042, skyTop: 0x0b0d14, skyHorizon: 0xd9803a, lamp: 1.0, head: 1.0 },
  // 4 - golden finale
  { sunColor: 0xffc46a, sunI: 4.6, sunDir: [0.7, 0.3, -0.35], hemiSky: 0x8896b4, hemiGround: 0x2e271d, hemiI: 0.85, envI: 0.7, exposure: 0.95, fog: 0x2a2620, fogD: 0.004, skyTop: 0x0a0d13, skyHorizon: 0xe5a04a, lamp: 1.0, head: 1.0 },
];

export interface MoodState {
  lamp: number;
  head: number;
}

const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // always at far plane
}`;
const skyFrag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop, uHorizon, uSunDir, uSunColor;
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
void main(){
  float h = clamp(vDir.y, -0.2, 1.0);
  float t = pow(max(h, 0.0), 0.55);
  vec3 col = mix(uHorizon, uTop, t);
  float sun = max(dot(normalize(vDir), uSunDir), 0.0);
  col += uSunColor * (pow(sun, 6.0) * 0.45 + pow(sun, 90.0) * 1.2) * smoothstep(-0.05, 0.25, vDir.y + 0.1);
  // faint stars
  vec3 g = floor(vDir * 260.0);
  float st = step(0.9985, hash(g)) * smoothstep(0.35, 0.8, vDir.y);
  col += vec3(st) * 0.5;
  col = mix(col, uHorizon * 0.5, smoothstep(0.0, -0.2, vDir.y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Lighting {
  group = new THREE.Group();
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  sky: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  fog: THREE.FogExp2;
  envTex: THREE.Texture;
  private pmrem: THREE.PMREMGenerator;
  private cA = new THREE.Color();
  private cB = new THREE.Color();
  private dir = new THREE.Vector3();
  private dirB = new THREE.Vector3();
  state: MoodState = { lamp: 0.7, head: 1 };

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, q: QualitySettings) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    this.envTex = this.pmrem.fromScene(env, 0.04).texture;
    env.dispose();
    scene.environment = this.envTex;

    this.hemi = new THREE.HemisphereLight(0x8899aa, 0x222222, 0.8);
    this.sun = new THREE.DirectionalLight(0xffffff, 4);
    this.sun.castShadow = true;
    const r = q.shadowRange;
    this.sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    Object.assign(this.sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.rim = new THREE.DirectionalLight(0x6f8fff, 0.9);
    this.rim.position.set(30, 20, -40);
    this.group.add(this.hemi, this.sun, this.sun.target, this.rim);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      uniforms: {
        uTop: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 0.3, 1) },
        uSunColor: { value: new THREE.Color() },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.group.add(this.sky);

    this.fog = new THREE.FogExp2(0x222222, 0.004);
    scene.fog = this.fog;
    scene.add(this.group);
  }

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, moodIdx: number, focus: THREE.Vector3, camPos: THREE.Vector3) {
    const i0 = Math.min(MOODS.length - 1, Math.max(0, Math.floor(moodIdx)));
    const i1 = Math.min(MOODS.length - 1, i0 + 1);
    const t = Math.min(1, Math.max(0, moodIdx - i0));
    const a = MOODS[i0];
    const b = MOODS[i1];
    const L = (x: number, y: number) => x + (y - x) * t;
    const col = (ca: number, cb: number, out: THREE.Color) => out.setHex(ca).lerp(this.cB.setHex(cb), t);

    this.sun.color.copy(col(a.sunColor, b.sunColor, this.cA));
    this.sun.intensity = L(a.sunI, b.sunI);
    this.dir.set(...a.sunDir).normalize();
    this.dirB.set(...b.sunDir).normalize();
    this.dir.lerp(this.dirB, t).normalize();
    this.sun.position.copy(focus).addScaledVector(this.dir, 90);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();

    this.hemi.color.copy(col(a.hemiSky, b.hemiSky, this.cA));
    this.hemi.groundColor.copy(col(a.hemiGround, b.hemiGround, this.cA));
    this.hemi.intensity = L(a.hemiI, b.hemiI);
    scene.environmentIntensity = L(a.envI, b.envI);
    renderer.toneMappingExposure = L(a.exposure, b.exposure);
    this.fog.color.copy(col(a.fog, b.fog, this.cA));
    this.fog.density = L(a.fogD, b.fogD);

    const u = this.skyMat.uniforms;
    u.uTop.value.copy(col(a.skyTop, b.skyTop, this.cA));
    u.uHorizon.value.copy(col(a.skyHorizon, b.skyHorizon, this.cA));
    u.uSunDir.value.copy(this.dir);
    u.uSunColor.value.copy(this.sun.color);
    this.sky.position.copy(camPos);

    this.state.lamp = L(a.lamp, b.lamp);
    this.state.head = L(a.head, b.head);
  }

  dispose() {
    this.envTex.dispose();
    this.pmrem.dispose();
    this.skyMat.dispose();
    (this.sky.geometry as THREE.BufferGeometry).dispose();
    this.sun.shadow.map?.dispose();
  }
}
