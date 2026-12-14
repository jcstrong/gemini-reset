import * as THREE from 'three';
import type { OdysseyMoonSpec } from './moons';

/* -------------------------------------------------------------------------- */
/*  Shared Odyssey Power Moon Proportions (measured from official SMO refs)   */
/* -------------------------------------------------------------------------- */

const MOON_OUTER_R = 1.12;
const MOON_INNER_R = 1.0;
const MOON_OFFSET = 1.34;
const MOON_TILT_Z = -0.436; // -25 deg clockwise so concave cutout faces upper-left (~155 deg)
const MOON_SHIFT_X = 0.1;
const MOON_SHIFT_Y = -0.06;
const MOON_MAX_DEPTH = 0.42;
const MOON_ORB_R = 0.218;

const MOON_X_TIP =
  (MOON_INNER_R * MOON_INNER_R - MOON_OUTER_R * MOON_OUTER_R - MOON_OFFSET * MOON_OFFSET) /
  (2 * MOON_OFFSET);
const MOON_Y_TIP = Math.sqrt(Math.max(0.001, MOON_OUTER_R * MOON_OUTER_R - MOON_X_TIP * MOON_X_TIP));
const MOON_OUTER_ARC = Math.acos(THREE.MathUtils.clamp(MOON_X_TIP / MOON_OUTER_R, -1, 1));
const MOON_INNER_ARC = Math.acos(
  THREE.MathUtils.clamp((MOON_X_TIP + MOON_OFFSET) / MOON_INNER_R, -1, 1)
);

function transformMoonXY(x: number, y: number): [number, number] {
  const c = Math.cos(MOON_TILT_Z);
  const s = Math.sin(MOON_TILT_Z);
  return [x * c - y * s + MOON_SHIFT_X, x * s + y * c + MOON_SHIFT_Y];
}

function getMoonTipOrbCenters(): [THREE.Vector3, THREE.Vector3] {
  // Embed horn cusps ~48% into the two spherical tip orbs for a watertight join
  const [tx, ty] = transformMoonXY(MOON_X_TIP - 0.088, MOON_Y_TIP + 0.062);
  const [bx, by] = transformMoonXY(MOON_X_TIP - 0.088, -MOON_Y_TIP - 0.062);
  return [new THREE.Vector3(tx, ty, 0), new THREE.Vector3(bx, by, 0)];
}

/**
 * Plump, smoothly rounded Super Mario Odyssey Power Moon crescent body.
 * Sweeps a pillowed superellipse cross-section between the outer and inner
 * arcs; the two tapered tips embed seamlessly into the iconic tip orbs.
 */
export function createOdysseyMoonGeometry(arcSegments = 128, ringSegments = 32): THREE.BufferGeometry {
  const rows = Math.max(24, Math.round(arcSegments));
  const cols = Math.max(20, Math.round(ringSegments));
  const vertices: number[] = [];
  const indices: number[] = [];
  const ring = (i: number, j: number) => 1 + (i - 1) * cols + (j % cols);
  const end = ring(rows, 0);

  const superExp = 2.3;

  for (let i = 0; i <= rows; i++) {
    const t = (2 * i) / rows - 1;
    const ax0 = MOON_OUTER_R * Math.cos(t * MOON_OUTER_ARC);
    const ay0 = MOON_OUTER_R * Math.sin(t * MOON_OUTER_ARC);
    const bx0 = -MOON_OFFSET + MOON_INNER_R * Math.cos(t * MOON_INNER_ARC);
    const by0 = MOON_INNER_R * Math.sin(t * MOON_INNER_ARC);

    const [ax, ay] = transformMoonXY(ax0, ay0);
    const [bx, by] = transformMoonXY(bx0, by0);

    if (i === 0 || i === rows) {
      vertices.push(ax, ay, 0);
      continue;
    }

    const mx = 0.5 * (ax + bx);
    const my = 0.5 * (ay + by);
    const hx = 0.5 * (ax - bx);
    const hy = 0.5 * (ay - by);
    const depth = MOON_MAX_DEPTH * Math.pow(Math.max(0, 1 - t * t), 0.54);

    for (let j = 0; j < cols; j++) {
      const angle = (2 * Math.PI * j) / cols;
      const u = Math.cos(angle);
      const v = Math.sin(angle);
      // Smooth pillowed superellipse: plump dome with softly full rims
      const scale = Math.pow(
        Math.pow(Math.abs(u), superExp) + Math.pow(Math.abs(v), superExp),
        -1 / superExp
      );
      const rx = u * scale;
      const rz = v * scale;
      vertices.push(mx + rx * hx, my + rx * hy, depth * rz);

      const a = ring(i, j);
      const b = ring(i, j + 1);
      if (i === 1) indices.push(0, b, a);
      if (i === rows - 1) indices.push(a, b, end);
      else indices.push(a, a + cols, b, b, a + cols, b + cols);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Guarantee outward-facing normals (check front belly vertex at middle row)
  const midRow = Math.floor(rows / 2);
  const frontJ = Math.floor(cols / 4); // angle = pi/2 -> +Z
  const checkIdx = ring(midRow, frontJ);
  if (geo.getAttribute('normal').getZ(checkIdx) < 0) {
    const idx = geo.getIndex()!;
    for (let k = 0; k < idx.count; k += 3) {
      const tmp = idx.getX(k + 1);
      idx.setX(k + 1, idx.getX(k + 2));
      idx.setX(k + 2, tmp);
    }
    geo.computeVertexNormals();
  }

  geo.computeBoundingSphere();
  return geo;
}

/** Sample front (+Z) surface z and outward normal on the crescent at (x, y). */
function sampleCrescentFrontSurface(
  geometry: THREE.BufferGeometry,
  x: number,
  y: number
): { z: number; normal: THREE.Vector3 } {
  const pos = geometry.getAttribute('position');
  const idx = geometry.getIndex();
  if (!idx) return { z: MOON_MAX_DEPTH * 0.9, normal: new THREE.Vector3(0, 0, 1) };

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const triN = new THREE.Vector3();

  let bestZ = -Infinity;
  const bestN = new THREE.Vector3(0, 0, 1);

  for (let k = 0; k < idx.count; k += 3) {
    const ia = idx.getX(k);
    const ib = idx.getX(k + 1);
    const ic = idx.getX(k + 2);
    const az = pos.getZ(ia);
    const bz = pos.getZ(ib);
    const cz = pos.getZ(ic);
    if (az <= 0 && bz <= 0 && cz <= 0) continue;

    const ax = pos.getX(ia);
    const ay = pos.getY(ia);
    const bx = pos.getX(ib);
    const by = pos.getY(ib);
    const cx = pos.getX(ic);
    const cy = pos.getY(ic);

    const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(denom) < 1e-8) continue;
    const w1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / denom;
    if (w1 < -0.001) continue;
    const w2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / denom;
    if (w2 < -0.001) continue;
    const w3 = 1 - w1 - w2;
    if (w3 < -0.001) continue;

    const z = w1 * az + w2 * bz + w3 * cz;
    if (z > bestZ) {
      bestZ = z;
      a.set(ax, ay, az);
      b.set(bx, by, bz);
      c.set(cx, cy, cz);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      triN.crossVectors(ab, ac).normalize();
      if (triN.z < 0) triN.negate();
      bestN.copy(triN);
    }
  }

  return bestZ > -Infinity
    ? { z: bestZ, normal: bestN }
    : { z: MOON_MAX_DEPTH * 0.9, normal: new THREE.Vector3(0, 0, 1) };
}

/** Metallic silver-blue chrome rim tubes hugging the outer & inner crescent edges for Multi Moon. */
function createCrescentRimGeometries(): THREE.BufferGeometry[] {
  const outerPts: THREE.Vector3[] = [];
  const innerPts: THREE.Vector3[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = -0.96 + (1.92 * i) / steps;
    const [ox, oy] = transformMoonXY(
      MOON_OUTER_R * Math.cos(t * MOON_OUTER_ARC),
      MOON_OUTER_R * Math.sin(t * MOON_OUTER_ARC)
    );
    const [ix, iy] = transformMoonXY(
      -MOON_OFFSET + MOON_INNER_R * Math.cos(t * MOON_INNER_ARC),
      MOON_INNER_R * Math.sin(t * MOON_INNER_ARC)
    );
    outerPts.push(new THREE.Vector3(ox, oy, 0));
    innerPts.push(new THREE.Vector3(ix, iy, 0));
  }
  const outerCurve = new THREE.CatmullRomCurve3(outerPts);
  const innerCurve = new THREE.CatmullRomCurve3(innerPts);
  return [
    new THREE.TubeGeometry(outerCurve, 56, 0.092, 12, false),
    new THREE.TubeGeometry(innerCurve, 44, 0.082, 12, false),
  ];
}

/** 5-pointed royal crown body floating atop the Multi Moon. */
function createMultiMoonCrownBodyGeometry(): THREE.BufferGeometry {
  const segs = 60;
  const rBottom = 0.29;
  const rTop = 0.41;
  const wall = 0.055;
  const hValley = 0.17;
  const hPeak = 0.42;

  const heightAt = (theta: number) => {
    // 5 crisp-yet-smoothly-rounded crown points
    const phase = ((theta / (Math.PI * 2)) * 5) % 1;
    const tri = 1 - Math.abs(2 * phase - 1);
    const shaped = Math.pow(tri, 1.35);
    return hValley + (hPeak - hValley) * shaped;
  };

  const positions: number[] = [];
  const indices: number[] = [];

  // 4 rings: 0=outer-bottom, 1=outer-top, 2=inner-top, 3=inner-bottom
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const h = heightAt(th);
    positions.push(
      rBottom * c, 0, rBottom * s,
      rTop * c, h, rTop * s,
      (rTop - wall) * c, h, (rTop - wall) * s,
      (rBottom - wall) * c, 0, (rBottom - wall) * s
    );
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Outer wall
    indices.push(a + 0, a + 1, b + 0, b + 0, a + 1, b + 1);
    // Top bevel rim
    indices.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
    // Inner wall
    indices.push(a + 2, a + 3, b + 2, b + 2, a + 3, b + 3);
    // Bottom rim
    indices.push(a + 3, a + 0, b + 3, b + 3, a + 0, b + 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Power Star Geometry (sculptural 5-point pillowed star with arm ridges)    */
/* -------------------------------------------------------------------------- */

const STAR_DEPTH = 0.45;

function starRadius(theta: number): number {
  const step = Math.PI / 5;
  const flank = (angle: number) => {
    const a = Math.abs(Math.atan2(Math.sin(5 * angle), Math.cos(5 * angle))) / 5;
    return Math.sin(step) / (Math.sin(step - a) / 1.46 + Math.sin(a) / 0.64);
  };
  const a = theta - Math.PI / 2;
  let sum = 0;
  let weight = 0;
  for (let i = -4; i <= 4; i++) {
    const w = 5 - Math.abs(i);
    sum += w * flank(a + i * 0.024);
    weight += w;
  }
  return sum / weight;
}

/** Pillowed 5-pointed Super Mario Power Star with crisp glowing arm ridges. */
export function createPowerStarGeometry(around = 180, lat = 44): THREE.BufferGeometry {
  const positions: number[] = [0, 0, STAR_DEPTH];
  const indices: number[] = [];
  const outline = Array.from({ length: around }, (_, i) => starRadius((i * Math.PI * 2) / around));

  for (let v = 1; v < lat; v++) {
    const phi = (v / lat) * Math.PI;
    const u = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const z = STAR_DEPTH * Math.sign(cosPhi) * Math.pow(Math.abs(cosPhi), 0.84);
    // Blend tiny inner circle near the pole into full star contour so arm ridges stay clean
    const blend = Math.pow(u, 0.72);
    for (let j = 0; j < around; j++) {
      const th = (j / around) * Math.PI * 2;
      const r = u * THREE.MathUtils.lerp(0.84, outline[j], blend);
      positions.push(r * Math.cos(th), r * Math.sin(th), z);
    }
  }

  const southPole = positions.length / 3;
  positions.push(0, 0, -STAR_DEPTH);

  const ringStart = (v: number) => 1 + (v - 1) * around;
  for (let j = 0; j < around; j++) {
    const jn = (j + 1) % around;
    indices.push(0, ringStart(1) + j, ringStart(1) + jn);
  }
  for (let v = 1; v < lat - 1; v++) {
    for (let j = 0; j < around; j++) {
      const jn = (j + 1) % around;
      const a = ringStart(v) + j;
      const b = ringStart(v + 1) + j;
      const c = ringStart(v + 1) + jn;
      const d = ringStart(v) + jn;
      indices.push(a, b, c, a, c, d);
    }
  }
  for (let j = 0; j < around; j++) {
    const jn = (j + 1) % around;
    indices.push(southPole, ringStart(lat - 1) + jn, ringStart(lat - 1) + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  if (geo.getAttribute('normal').getZ(0) < 0) {
    const idx = geo.getIndex()!;
    for (let k = 0; k < idx.count; k += 3) {
      const t = idx.getX(k + 1);
      idx.setX(k + 1, idx.getX(k + 2));
      idx.setX(k + 2, t);
    }
    geo.computeVertexNormals();
  }
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Textures (Halo, Prismatic Rays, Bokeh Orbs, Sparkles)                     */
/* -------------------------------------------------------------------------- */

/** Soft radial glow texture for the luminous halo behind the moon. */
export function createHaloTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, `${innerHex}a6`);
    grad.addColorStop(0.28, `${outerHex}70`);
    grad.addColorStop(0.58, `${outerHex}24`);
    grad.addColorStop(1.0, `${outerHex}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Subtle radial prismatic god-rays texture inspired by in-game Odyssey Power Moons. */
export function createPrismaticRaysTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const rays = [
      { angle: 0.15, span: 0.32, color: '255, 226, 92' },
      { angle: 0.95, span: 0.28, color: '96, 245, 168' },
      { angle: 1.72, span: 0.34, color: '86, 224, 255' },
      { angle: 2.55, span: 0.30, color: '148, 120, 255' },
      { angle: 3.38, span: 0.32, color: '255, 110, 222' },
      { angle: 4.25, span: 0.30, color: '255, 134, 96' },
      { angle: 5.15, span: 0.34, color: '198, 255, 108' },
    ];
    ctx.globalCompositeOperation = 'lighter';
    for (const r of rays) {
      const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.48);
      grad.addColorStop(0.0, `rgba(${r.color}, 0.0)`);
      grad.addColorStop(0.32, `rgba(${r.color}, 0.28)`);
      grad.addColorStop(0.68, `rgba(${r.color}, 0.10)`);
      grad.addColorStop(1.0, `rgba(${r.color}, 0.0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, size * 0.48, r.angle - r.span, r.angle + r.span);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft glowing colorful bokeh orb texture (seen floating around Odyssey moons). */
export function createBokehOrbTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 2, c, c, c);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.24, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 4-point Nintendo starburst sparkle texture. */
export function createSparkleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 40);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.3, 'rgba(255,255,255,0.55)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, 4);
    ctx.quadraticCurveTo(cx + 5, cy - 5, size - 4, cy);
    ctx.quadraticCurveTo(cx + 5, cy + 5, cx, size - 4);
    ctx.quadraticCurveTo(cx - 5, cy + 5, 4, cy);
    ctx.quadraticCurveTo(cx - 5, cy - 5, cx, 4);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Shared presentation angle matching the official front-3/4 Super Mario Odyssey pose. */
export function moonPose(spec: OdysseyMoonSpec): number {
  return spec.kind === 'multi' ? 0.24 : spec.kind === 'star' ? -0.14 : 0.16;
}

/* -------------------------------------------------------------------------- */
/*  Shaders: Moon Body, Prismatic Aura, Sapphire Eyes, Chrome Trim, Ghost     */
/* -------------------------------------------------------------------------- */

/**
 * Translucent "already collected" moon: glassy pale-blue shell, bright Fresnel
 * edges, faceted highlights and a slow shimmer band sweeping across.
 */
function createGhostCrystalMaterial(
  spec: OdysseyMoonSpec,
  side: THREE.Side,
  alphaScale: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    uniforms: {
      uBaseColor: { value: new THREE.Color(spec.baseHex) },
      uRimColor: { value: new THREE.Color(spec.tintHex) },
      uDeepColor: { value: new THREE.Color(spec.accentHex) },
      uTime: { value: 0 },
      uAlphaScale: { value: alphaScale },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform vec3 uDeepColor;
      uniform float uTime;
      uniform float uAlphaScale;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalView);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.2);

        vec3 L1 = normalize(vec3(-0.35, 0.82, 0.65));
        vec3 L2 = normalize(vec3(0.75, -0.35, 0.5));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0);
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 26.0) * 0.42;

        vec3 R = reflect(-V, N);
        vec3 ray = refract(-V, N, 0.74);
        vec2 q = vLocalPos.xy + ray.xy * (gl_FrontFacing ? 0.58 : -0.38);
        float sweep = dot(q, vec2(1.55, 1.1)) - uTime * 0.56;
        float band = cos(2.4 * sweep + R.x * 0.6);
        float glint = smoothstep(0.955, 0.999, band);
        float plane = smoothstep(-0.16, 0.14, R.y - R.x * 0.43);
        float inner = smoothstep(0.93, 1.0, cos(dot(q, vec2(7.0, -4.0)) + R.y * 3.0));
        float edge = smoothstep(0.24, 0.9, fresnel);
        vec3 body = mix(uDeepColor * 0.78, uBaseColor, 0.12 + 0.56 * plane + 0.18 * ndotv);
        vec3 color = mix(body, uRimColor, edge);
        color += uRimColor * (0.55 * glint + 0.2 * inner) + vec3(spec1 + spec2);
        float alpha = 0.36 + 0.1 * plane + 0.62 * fresnel + spec1 + 0.24 * glint + 0.12 * inner;
        gl_FragColor = vec4(color, min(0.96, alpha * uAlphaScale));
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Luminous Super Mario Odyssey moon & star body material:
 * - Soft subsurface wrap shading so the moon feels internally lit (never muddy)
 * - Subtle frosted-pearl micro-shimmer inside the glossy clearcoat speculars
 * - Bright creamy-white Fresnel edge glow + hint of iridescent rainbow rim
 */
function createMoonBodyMaterial(spec: OdysseyMoonSpec, rimStrength: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      base: { value: new THREE.Color(spec.baseHex) },
      shade: { value: new THREE.Color(spec.accentHex) },
      glow: { value: new THREE.Color(spec.glowHex) },
      tint: { value: new THREE.Color(spec.tintHex) },
      metal: { value: spec.metalness ?? 0.25 },
      gloss: { value: 22 / (spec.roughness ?? 0.16) },
      strength: { value: rimStrength },
      emission: {
        value: new THREE.Color(spec.emissiveHex).multiplyScalar(spec.emissiveIntensity ?? 0.32),
      },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalMatrix * normal;
        vViewPos = -p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 base, shade, glow, tint, emission;
      uniform float metal, gloss, strength, uTime;
      varying vec3 vNormalView, vViewPos, vLocalPos;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }

      vec3 rainbow(float t) {
        return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float facing = clamp(dot(N, V), 0.0, 1.0);

        // Delicate porcelain-pearl micro-shimmer inside specular highlights
        vec3 q = vLocalPos * 34.0;
        float nx = noise3(q + vec3(1.7, 0.0, 0.0)) - noise3(q - vec3(1.7, 0.0, 0.0));
        float ny = noise3(q + vec3(0.0, 1.7, 0.0)) - noise3(q - vec3(0.0, 1.7, 0.0));
        float nz = noise3(q + vec3(0.0, 0.0, 1.7)) - noise3(q - vec3(0.0, 0.0, 1.7));
        vec3 coatN = normalize(N + vec3(nx, ny, nz) * 0.015);

        // Soft luminous subsurface wrap shading (never dark/muddy)
        vec3 Lkey = normalize(vec3(-0.22, 0.74, 0.64));
        float ndotl = dot(N, Lkey);
        float wrap = smoothstep(-0.68, 0.86, ndotl);
        vec3 c = mix(shade * (0.86 - metal * 0.14), base, 0.28 + 0.72 * wrap);

        // Warm internal self-luminescence strongest across the plump center
        c += emission * (0.30 + 0.54 * wrap) * (0.55 + 0.45 * facing);

        // Smooth glossy clearcoat reflection (upper crown + right-cheek catchlight)
        vec3 R = reflect(-V, coatN);
        float sky = smoothstep(0.26, 0.92, R.y);
        float spec1 = pow(max(0.0, dot(coatN, normalize(vec3(-0.12, 0.80, 0.59) + V))), gloss * 0.62);
        float spec2 = pow(max(0.0, dot(coatN, normalize(vec3(0.76, -0.22, 0.61) + V))), gloss * 0.50);
        float microGlint = 0.88 + 0.24 * noise3(vLocalPos * 48.0);

        c = mix(c, glow, 0.14 * sky);
        c += mix(tint, vec3(1.0), 0.76) * (spec1 * 0.78 + spec2 * 0.44) * microGlint;

        // Luminous creamy-white silhouette rim + subtle Odyssey prismatic iridescence
        float rim = pow(1.0 - facing, 2.25);
        float outerRim = pow(1.0 - facing, 3.6);
        float hue = atan(N.y, N.x) / 6.28318 * 1.3 - uTime * 0.09;
        vec3 prism = pow(0.5 + 0.5 * cos(6.28318 * (hue + vec3(0.0, 0.33, 0.67))), vec3(1.9));
        vec3 rimCol = mix(mix(glow, vec3(1.0), 0.52), prism, 0.30 * outerRim);
        c += rimCol * rim * strength * (0.94 + 0.06 * sin(uTime * 2.2));

        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Signature Super Mario Odyssey prismatic rainbow aura shell hugging the moon
 * silhouette (including both pom-pom tip orbs). Rendered as a softly feathered
 * inverted hull behind the moon so it stays seamless at every 3D spin angle.
 */
function createPrismaticAuraMaterial(
  spec: OdysseyMoonSpec,
  expand: number,
  opacity: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uGlow: { value: new THREE.Color(spec.glowHex) },
      uExpand: { value: expand },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uExpand;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 expanded = position + normalize(normal) * uExpand;
        vec4 mv = modelViewMatrix * vec4(expanded, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uGlow;
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      vec3 rainbow(float t) {
        // Linear-space saturated spectrum so sRGB output stays vivid like SMO Switch captures
        vec3 srgb = 0.52 + 0.48 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
        return pow(clamp(srgb, 0.0, 1.0), vec3(2.1));
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        // BackSide: -N faces camera at center, perpendicular at outer hull silhouette
        float inner = clamp(dot(-N, V), 0.0, 1.0);
        float fade = pow(inner, 1.55);
        float hue = atan(N.y, N.x) / 6.28318 * 1.4 - uTime * 0.11;
        vec3 prism = rainbow(hue);
        vec3 col = mix(prism, mix(uGlow, vec3(1.0), 0.2), 0.22);
        float alpha = fade * uOpacity * (0.94 + 0.06 * sin(uTime * 2.0 + hue * 6.28));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Iconic Super Mario Odyssey Power Moon metallic sapphire-chrome vertical eyes:
 * bright white top catchlight, dark steel-navy center, vivid royal-cobalt lower sheen.
 */
function createMoonEyeMaterial(isGhost: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: isGhost,
    depthWrite: !isGhost,
    uniforms: {
      uGhost: { value: isGhost ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      varying float vEyeFacing;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mv.xyz;
        // Eye capsule local +Z points outward from its host cheek; fade far-side ghost eyes cleanly
        vec3 eyeFwd = normalize(mat3(modelViewMatrix) * vec3(0.0, 0.0, 1.0));
        vEyeFacing = dot(eyeFwd, normalize(vViewPos));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uGhost;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      varying float vEyeFacing;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        vec3 R = reflect(-V, N);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Normalize vertical coordinate along the capsule (~[-0.28, +0.28])
        float yn = clamp(vLocalPos.y / 0.28, -1.0, 1.0);
        float xn = clamp(vLocalPos.x / 0.084, -1.0, 1.0);

        // Linear-space deep charcoal-navy core + rich royal sapphire lower reflection (matches SMO Switch screenshots)
        vec3 darkSteel = vec3(0.011, 0.020, 0.048);
        vec3 midChrome = vec3(0.042, 0.068, 0.125);
        vec3 sapphire = vec3(0.026, 0.165, 0.82);
        vec3 skyBlue = vec3(0.14, 0.44, 0.98);

        float upperBand = smoothstep(-0.05, 0.44, yn);
        float lowerBlue = smoothstep(0.10, -0.76, yn) * smoothstep(0.12, 0.62, ndotv);
        vec3 col = mix(darkSteel, midChrome, upperBand * 0.65);
        col = mix(col, sapphire, lowerBlue * 0.95);
        col += skyBlue * pow(max(0.0, -yn), 2.1) * pow(ndotv, 1.4) * 0.34;

        // Crisp bright white top oval catchlight (iconic SMO eye highlight)
        vec2 hlDist = vec2(xn * 1.18, (yn - 0.56) * 1.95);
        float topCatch = smoothstep(0.86, 0.24, length(hlDist));
        float spec = pow(max(0.0, dot(N, normalize(vec3(-0.08, 0.55, 0.82) + V))), 44.0);
        col = mix(col, vec3(1.0), clamp(topCatch * 0.98 + spec * 0.45, 0.0, 1.0));

        // Crisp dark midnight-steel bezel separating the eye from bright moon colors
        float bezel = smoothstep(0.56, 0.10, ndotv);
        col = mix(col, vec3(0.014, 0.028, 0.072), bezel * 0.88);
        col += vec3(0.16, 0.32, 0.68) * smoothstep(0.35, 0.85, R.y) * bezel * 0.22;

        if (uGhost > 0.5) {
          float frontFade = smoothstep(-0.08, 0.22, vEyeFacing);
          if (frontFade < 0.01) discard;
          vec3 ghostCol = mix(vec3(0.18, 0.58, 0.95), vec3(0.95, 0.99, 1.0), topCatch * 0.88 + (1.0 - ndotv) * 0.45);
          gl_FragColor = vec4(ghostCol, (0.44 + 0.38 * topCatch + 0.22 * (1.0 - ndotv)) * frontFade);
        } else {
          gl_FragColor = vec4(col, 1.0);
        }
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Classic Super Mario Power Star dark charcoal-espresso oval eyes with bright top catchlight. */
function createStarEyeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float yn = clamp(vLocalPos.y / 0.26, -1.0, 1.0);
        float xn = clamp(vLocalPos.x / 0.078, -1.0, 1.0);

        // Linear-space rich warm charcoal-espresso matching Power Star screenshot #44
        vec3 base = mix(vec3(0.025, 0.020, 0.018), vec3(0.075, 0.062, 0.056), ndotv * 0.8);
        vec2 hlDist = vec2(xn * 1.45, (yn - 0.52) * 1.85);
        float catchlight = smoothstep(0.76, 0.26, length(hlDist));
        vec3 col = mix(base, vec3(1.0), catchlight * 0.98);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Glossy silver-to-cobalt-blue metallic chrome trim for Multi Moon rims, orbs, and crown. */
function createChromeTrimMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        vec3 R = reflect(-V, N);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Linear-space SMO Multi Moon chrome: bright silver sky -> bold royal-cobalt horizon -> pale silver bounce
        vec3 skyTop = vec3(0.92, 0.96, 1.0);
        vec3 skyMid = vec3(0.24, 0.52, 0.96);
        vec3 horizon = vec3(0.015, 0.075, 0.62);
        vec3 lower = vec3(0.45, 0.68, 0.98);

        vec3 env = mix(horizon, skyMid, smoothstep(-0.08, 0.34, R.y));
        env = mix(env, skyTop, smoothstep(0.30, 0.78, R.y));
        env = mix(env, lower, smoothstep(-0.18, -0.76, R.y) * 0.76);

        float spec = pow(max(0.0, dot(N, normalize(vec3(-0.25, 0.72, 0.65) + V))), 48.0);
        float fresnel = pow(1.0 - ndotv, 2.5);
        vec3 col = env + vec3(1.0) * spec * 0.88 + vec3(0.35, 0.62, 1.0) * fresnel * 0.28;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/* -------------------------------------------------------------------------- */
/*  Eyes Placement Helpers (Double-sided for 360° 3D Spin)                    */
/* -------------------------------------------------------------------------- */

function createMoonEyesGroup(
  crescentGeo: THREE.BufferGeometry,
  eyeGeo: THREE.BufferGeometry,
  eyeMat: THREE.Material,
  sides: readonly (1 | -1)[] = [1, -1]
): THREE.Group {
  const group = new THREE.Group();
  // Measured directly from official SMO renders & in-game screenshots
  const eyeCoords: [number, number][] = [
    [0.11, -0.15],
    [0.49, -0.155],
  ];

  for (const [ex, ey] of eyeCoords) {
    const hit = sampleCrescentFrontSurface(crescentGeo, ex, ey);
    for (const side of sides) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, ey, side * (hit.z - 0.012));
      // Follow local cheek slope gently so the capsule sits flush from all angles
      const yaw = Math.atan2(hit.normal.x, hit.normal.z) * 0.65;
      const pitch = -Math.atan2(hit.normal.y, hit.normal.z) * 0.55;
      if (side === 1) {
        eye.rotation.set(pitch, yaw, 0);
      } else {
        eye.rotation.set(-pitch, Math.PI - yaw, 0);
      }
      group.add(eye);
    }
  }
  return group;
}

function createStarEyesGroup(
  eyeGeo: THREE.BufferGeometry,
  eyeMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  for (const side of [1, -1]) {
    for (const dx of [-0.195, 0.195]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(dx, 0.03, side * (STAR_DEPTH - 0.022));
      const tiltY = dx * 0.34;
      eye.rotation.y = side === 1 ? tiltY : Math.PI - tiltY;
      group.add(eye);
    }
  }
  return group;
}

/* -------------------------------------------------------------------------- */
/*  Rig Builder                                                               */
/* -------------------------------------------------------------------------- */

export interface BuildMoonRigOptions {
  /** Include the subtle outer rainbow prismatic aura shell (default true). */
  prismaticAura?: boolean;
  /** Scale of the prismatic aura opacity (e.g. lower for small 192px thumbnails). */
  auraOpacity?: number;
}

export interface BuiltMoonRig {
  root: THREE.Group;
  shaderMaterials: THREE.ShaderMaterial[];
  haloSprite: THREE.Sprite;
  raysSprite: THREE.Sprite | null;
  crownGroup: THREE.Group | null;
  dispose: () => void;
}

/**
 * Builds a complete glowing 3D Super Mario Odyssey Power Moon rig for any variant:
 * - One of the 10 Kingdom Power Moons (plump crescent + 2 tip orbs + sapphire chrome eyes + prismatic aura)
 * - Translucent Ghostly Crystal Moon (already-collected moon with orbs & glass eyes)
 * - Triple Multi Moon (3 fanned crescents + chrome rims + 6 chrome tip orbs + floating 5-point crown)
 * - Mushroom Kingdom Power Star (pillowed 5-point star + classic charcoal eyes + prismatic aura)
 */
export function buildOdysseyMoonRig(
  spec: OdysseyMoonSpec,
  sharedGeometry?: THREE.BufferGeometry,
  options: BuildMoonRigOptions = {}
): BuiltMoonRig {
  const { prismaticAura = true, auraOpacity = 0.56 } = options;

  const root = new THREE.Group();
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const shaderMaterials: THREE.ShaderMaterial[] = [];

  const getMoonGeometry = () => {
    if (sharedGeometry) return sharedGeometry;
    const g = createOdysseyMoonGeometry();
    ownedGeometries.push(g);
    sharedGeometry = g;
    return g;
  };

  const trackShader = (m: THREE.ShaderMaterial) => {
    materials.push(m);
    shaderMaterials.push(m);
    return m;
  };

  const kind = spec.kind;
  let crownGroup: THREE.Group | null = null;

  if (kind === 'ghost') {
    const geometry = getMoonGeometry();
    const orbGeo = new THREE.SphereGeometry(MOON_ORB_R, 28, 22);
    const eyeGeo = new THREE.CapsuleGeometry(0.084, 0.38, 10, 18);
    eyeGeo.scale(1.0, 1.0, 0.56);
    ownedGeometries.push(orbGeo, eyeGeo);

    const backMat = trackShader(createGhostCrystalMaterial(spec, THREE.BackSide, 0.62));
    const frontMat = trackShader(createGhostCrystalMaterial(spec, THREE.FrontSide, 1.0));
    const eyeMat = trackShader(createMoonEyeMaterial(true));

    const [topOrb, botOrb] = getMoonTipOrbCenters();
    for (const [geo, pos] of [
      [geometry, null],
      [orbGeo, topOrb],
      [orbGeo, botOrb],
    ] as const) {
      const back = new THREE.Mesh(geo, backMat);
      back.renderOrder = 1;
      const front = new THREE.Mesh(geo, frontMat);
      front.renderOrder = 2;
      if (pos) {
        back.position.copy(pos);
        front.position.copy(pos);
      }
      root.add(back, front);
    }

    const eyes = createMoonEyesGroup(geometry, eyeGeo, eyeMat);
    eyes.traverse((o) => {
      if (o instanceof THREE.Mesh) o.renderOrder = 3;
    });
    root.add(eyes);
  } else if (kind === 'multi') {
    const geometry = getMoonGeometry();
    const orbGeo = new THREE.SphereGeometry(MOON_ORB_R * 1.04, 24, 18);
    const rimGeos = createCrescentRimGeometries();
    const eyeGeo = new THREE.CapsuleGeometry(0.084, 0.38, 10, 18);
    eyeGeo.scale(1.0, 1.0, 0.56);
    const crownBodyGeo = createMultiMoonCrownBodyGeometry();
    const crownBandGeo = new THREE.TorusGeometry(0.295, 0.04, 12, 36);
    crownBandGeo.rotateX(Math.PI / 2);
    const crownOrbGeo = new THREE.SphereGeometry(0.072, 16, 12);
    ownedGeometries.push(orbGeo, ...rimGeos, eyeGeo, crownBodyGeo, crownBandGeo, crownOrbGeo);

    const bodyMat = trackShader(createMoonBodyMaterial(spec, 0.62));
    const chromeMat = trackShader(createChromeTrimMaterial());
    const eyeMat = trackShader(createMoonEyeMaterial(false));
    const auraMat = prismaticAura
      ? trackShader(createPrismaticAuraMaterial(spec, 0.13, auraOpacity * 0.78))
      : null;

    const [topOrb, botOrb] = getMoonTipOrbCenters();

    // 3 overlapping crescents fanned cleanly from back-right to front-left
    const layout = [
      { x: 0.34, y: 0.14, z: -0.52, s: 0.78, rz: -0.06, eyeSides: [-1] as const },
      { x: 0.06, y: 0.01, z: 0.0, s: 0.81, rz: 0.0, eyeSides: [] as const },
      { x: -0.22, y: -0.12, z: 0.52, s: 0.84, rz: 0.05, eyeSides: [1] as const },
    ];

    for (const l of layout) {
      const slice = new THREE.Group();
      slice.position.set(l.x, l.y, l.z);
      slice.scale.setScalar(l.s);
      slice.rotation.z = l.rz;

      slice.add(new THREE.Mesh(geometry, bodyMat));
      for (const rg of rimGeos) {
        slice.add(new THREE.Mesh(rg, chromeMat));
      }
      for (const p of [topOrb, botOrb]) {
        const orb = new THREE.Mesh(orbGeo, chromeMat);
        orb.position.copy(p);
        slice.add(orb);
      }
      if (auraMat) {
        const aura = new THREE.Mesh(geometry, auraMat);
        aura.renderOrder = -1;
        slice.add(aura);
      }
      if (l.eyeSides.length > 0) {
        slice.add(createMoonEyesGroup(geometry, eyeGeo, eyeMat, l.eyeSides));
      }
      root.add(slice);
    }

    // Floating 5-pointed royal crown above the three moons (matching SMO Multi Moon)
    crownGroup = new THREE.Group();
    crownGroup.position.set(0.06, 1.12, 0.02);
    crownGroup.scale.setScalar(1.06);
    crownGroup.rotation.z = -0.05;
    crownGroup.add(new THREE.Mesh(crownBodyGeo, bodyMat));
    const band = new THREE.Mesh(crownBandGeo, chromeMat);
    band.position.y = 0.035;
    crownGroup.add(band);
    for (let k = 0; k < 5; k++) {
      const th = ((k + 0.5) / 5) * Math.PI * 2;
      const tipOrb = new THREE.Mesh(crownOrbGeo, chromeMat);
      tipOrb.position.set(0.41 * Math.cos(th), 0.45, 0.41 * Math.sin(th));
      crownGroup.add(tipOrb);
    }
    root.add(crownGroup);

    root.position.y = -0.18;
    root.scale.setScalar(0.88);
  } else if (kind === 'star') {
    const geometry = createPowerStarGeometry();
    const eyeGeo = new THREE.CapsuleGeometry(0.078, 0.36, 10, 18);
    eyeGeo.scale(0.95, 1.0, 0.55);
    ownedGeometries.push(geometry, eyeGeo);

    const bodyMat = trackShader(createMoonBodyMaterial(spec, 0.54));
    const eyeMat = trackShader(createStarEyeMaterial());
    root.add(new THREE.Mesh(geometry, bodyMat));
    root.add(createStarEyesGroup(eyeGeo, eyeMat));

    if (prismaticAura) {
      const auraMat = trackShader(createPrismaticAuraMaterial(spec, 0.125, auraOpacity * 0.9));
      const aura = new THREE.Mesh(geometry, auraMat);
      aura.renderOrder = -1;
      root.add(aura);
    }
  } else {
    // Classic Kingdom Power Moon: plump crescent + 2 tip orbs + sapphire chrome eyes + prismatic aura
    const geometry = getMoonGeometry();
    const orbGeo = new THREE.SphereGeometry(MOON_ORB_R, 28, 22);
    const eyeGeo = new THREE.CapsuleGeometry(0.084, 0.38, 10, 18);
    eyeGeo.scale(1.0, 1.0, 0.56);
    ownedGeometries.push(orbGeo, eyeGeo);

    const bodyMat = trackShader(createMoonBodyMaterial(spec, 0.52));
    const eyeMat = trackShader(createMoonEyeMaterial(false));
    const [topOrb, botOrb] = getMoonTipOrbCenters();

    root.add(new THREE.Mesh(geometry, bodyMat));
    for (const p of [topOrb, botOrb]) {
      const orb = new THREE.Mesh(orbGeo, bodyMat);
      orb.position.copy(p);
      root.add(orb);
    }
    root.add(createMoonEyesGroup(geometry, eyeGeo, eyeMat));

    if (prismaticAura) {
      const auraMat = trackShader(createPrismaticAuraMaterial(spec, 0.135, auraOpacity));
      const bodyAura = new THREE.Mesh(geometry, auraMat);
      bodyAura.renderOrder = -1;
      root.add(bodyAura);
      for (const p of [topOrb, botOrb]) {
        const orbAura = new THREE.Mesh(orbGeo, auraMat);
        orbAura.position.copy(p);
        orbAura.renderOrder = -1;
        root.add(orbAura);
      }
    }
  }

  // Volumetric glow behind the moon
  const haloTex = createHaloTexture(
    kind === 'ghost' ? '#E0F7FF' : spec.tintHex,
    kind === 'ghost' ? '#45B8FF' : spec.baseHex
  );
  textures.push(haloTex);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    opacity: kind === 'ghost' ? 0.36 : kind === 'multi' || kind === 'star' ? 0.68 : 0.5,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  materials.push(haloMat);
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(4.3, 4.3, 1);
  haloSprite.position.set(0, 0, -1.2);
  haloSprite.renderOrder = -2;

  // Soft prismatic light rays behind solid Power Moons (disabled for ghost)
  let raysSprite: THREE.Sprite | null = null;
  if (kind !== 'ghost' && prismaticAura) {
    const raysTex = createPrismaticRaysTexture();
    textures.push(raysTex);
    const raysMat = new THREE.SpriteMaterial({
      map: raysTex,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(raysMat);
    raysSprite = new THREE.Sprite(raysMat);
    raysSprite.scale.set(4.5, 4.5, 1);
    raysSprite.position.set(0, 0, -1.35);
    raysSprite.renderOrder = -3;
  }

  const dispose = () => {
    for (const g of ownedGeometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { root, shaderMaterials, haloSprite, raysSprite, crownGroup, dispose };
}

/** Studio lights for auxiliary objects (bodies & eyes use analytic view-space shaders). */
export function addOdysseyLighting(scene: THREE.Scene, isDark: boolean): void {
  scene.add(new THREE.AmbientLight(isDark ? '#cfe0ff' : '#ffffff', isDark ? 0.25 : 0.35));
  scene.add(
    new THREE.HemisphereLight(isDark ? '#9cd0ff' : '#fffaf0', isDark ? '#1a2550' : '#8cc8ff', 0.45)
  );

  const key = new THREE.DirectionalLight('#fff6e0', 2.4);
  key.position.set(3.2, 4.6, 5.0);
  scene.add(key);

  const rim = new THREE.DirectionalLight('#bfe8ff', 1.6);
  rim.position.set(-4.5, 2.2, -3.0);
  scene.add(rim);

  const fill = new THREE.PointLight('#ffe6f4', 0.8, 14);
  fill.position.set(-2.6, -2.6, 3.6);
  scene.add(fill);
}
