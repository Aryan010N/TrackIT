import * as THREE from "three";

/** Lateral offsets (metres, left of travel direction is positive). */
export const ROAD_HALF = 5.2; // asphalt half-width
export const LANE_X = 3.0; // centre of the bus lane (left-hand traffic)

/** Landmarks, expressed in metres along the road. */
export const LANDMARKS = {
  start: 76,
  busStop: 410,
  crossingA: 215,
  crossingB: 812,
  gate: 828,
  schoolStop: 862,
  schoolX: 872,
};

const WAYPOINTS: [number, number][] = [
  [0, -70], [0, 0], [2, 70], [14, 140], [44, 200], [96, 236], [158, 248], [214, 272],
  [250, 322], [262, 386], [252, 450], [238, 512], [244, 574], [262, 630], [262, 690],
];

export interface PathFrame {
  x: number;
  z: number;
  yaw: number;
  tx: number;
  tz: number;
  lx: number; // left normal
  lz: number;
}

export class RoadPath {
  curve: THREE.CatmullRomCurve3;
  length: number;
  private _p = new THREE.Vector3();
  private _t = new THREE.Vector3();

  constructor() {
    this.curve = new THREE.CatmullRomCurve3(
      WAYPOINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      "centripetal",
    );
    this.curve.arcLengthDivisions = 4000;
    this.length = this.curve.getLength();
  }

  /** Frame at distance s (metres) with a lateral offset (left positive). */
  frame(s: number, lateral = 0, out: PathFrame = { x: 0, z: 0, yaw: 0, tx: 0, tz: 1, lx: 1, lz: 0 }): PathFrame {
    const u = Math.min(1, Math.max(0, s / this.length));
    this.curve.getPointAt(u, this._p);
    this.curve.getTangentAt(u, this._t);
    const tl = Math.hypot(this._t.x, this._t.z) || 1;
    out.tx = this._t.x / tl;
    out.tz = this._t.z / tl;
    out.lx = out.tz;
    out.lz = -out.tx;
    out.x = this._p.x + out.lx * lateral;
    out.z = this._p.z + out.lz * lateral;
    out.yaw = Math.atan2(out.tx, out.tz);
    return out;
  }
}

export const roadPath = new RoadPath();
