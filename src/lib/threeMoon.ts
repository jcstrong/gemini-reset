import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OdysseyMoonSpec } from './moons';

/* -------------------------------------------------------------------------- */
/*  Power Moon silhouette                                                     */
/*                                                                            */
/*  The Odyssey Power Moon is a chunky crescent (two offset circles) whose     */
/*  front and back faces are cut like a gem: two bevelled facets meeting in a  */
/*  crisp ridge that runs along the spine from tip to tip, plus a thin rounded */
/*  side wall. It has no face. The facets catch the environment differently,  */
/*  which gives the moon its signature two-tone candy/gem glint while spinning.*/
/* -------------------------------------------------------------------------- */

const MOON_R = 1.3; // outer circle radius
const INNER_C = new THREE.Vector2(0.74, 0.22); // inner (cut-out) circle centre
const INNER_R = 1.1; // inner circle radius
const RIDGE_RATIO = 0.29; // ridge height / local crescent width
const WALL_HALF = 0.075; // half thickness of the side wall at the belly

const INNER_D = INNER_C.length();
const TIP_HALF_ANGLE = Math.acos((MOON_R * MOON_R - INNER_R * INNER_R + INNER_D * INNER_D) / (2 * INNER_D) / MOON_R);
const INNER_THETA = Math.atan2(INNER_C.y, INNER_C.x);
const MAX_WIDTH = MOON_R - (INNER_R - INNER_D);

interface CrescentSection {
  inner: THREE.Vector2;
  outer: THREE.Vector2;
  width: number;
}

/** s in [0,1] walks the crescent from one tip, through the belly, to the other tip. */
function crescentSection(s: number): CrescentSection {
  const alpha = INNER_THETA + TIP_HALF_ANGLE + s * (2 * Math.PI - 2 * TIP_HALF_ANGLE);
  const ux = Math.cos(alpha);
  const uy = Math.sin(alpha);
  const ud = ux * INNER_C.x + uy * INNER_C.y;
  const disc = ud * ud - INNER_D * INNER_D + INNER_R * INNER_R;
  const tIn = Math.min(MOON_R, ud + Math.sqrt(Math.max(0, disc)));
  return {
    inner: new THREE.Vector2(ux * tIn, uy * tIn),
    outer: new THREE.Vector2(ux * MOON_R, uy * MOON_R),
    width: MOON_R - tIn,
  };
}

type Grid = THREE.Vector3[][];

/** Builds one smooth-shaded strip; flips winding so normals face `expected` at its centre. */
function stripGeometry(grid: Grid, expected: THREE.Vector3): THREE.BufferGeometry {
  const rows = grid.length;
  const cols = grid[0].length;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = grid[i][j];
      positions.push(p.x, p.y, p.z);
      uvs.push(i / (rows - 1), j / (cols - 1));
    }
  }
  const makeIndices = (flip: boolean) => {
    const idx: number[] = [];
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < cols - 1; j++) {
        const a = i * cols + j;
        const b = (i + 1) * cols + j;
        const c = (i + 1) * cols + j + 1;
        const d = i * cols + j + 1;
        if (flip) idx.push(a, c, b, a, d, c);
        else idx.push(a, b, c, a, c, d);
      }
    }
    return idx;
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(makeIndices(false));
  geo.computeVertexNormals();

  const mid = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  const n = new THREE.Vector3().fromBufferAttribute(geo.getAttribute('normal') as THREE.BufferAttribute, mid);
  if (n.dot(expected) < 0) {
    geo.setIndex(makeIndices(true));
    geo.computeVertexNormals();
  }
  return geo;
}

function mergeStrips(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let offset = 0;
  for (const g of parts) {
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    for (let k = 0; k < pos.count; k++) {
      positions.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      normals.push(nor.getX(k), nor.getY(k), nor.getZ(k));
      uvs.push(uv.getX(k), uv.getY(k));
    }
    const idx = g.getIndex();
    if (idx) for (let k = 0; k < idx.count; k++) indices.push(idx.getX(k) + offset);
    offset += pos.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  return out;
}

/**
 * Generates the faceted Super Mario Odyssey Power Moon crescent.
 * (Second argument kept for API compatibility: number of samples across each facet.)
 */
export function createOdysseyMoonGeometry(arcSegments = 120, facetSegments = 12): THREE.BufferGeometry {
  const across = Math.max(4, Math.round(facetSegments / 3));
  const wallRows = 6;

  const frontIn: Grid = [];
  const frontOut: Grid = [];
  const backIn: Grid = [];
  const backOut: Grid = [];
  const wallIn: Grid = [];
  const wallOut: Grid = [];

  for (let i = 0; i <= arcSegments; i++) {
    const s = (1 - Math.cos((i / arcSegments) * Math.PI)) / 2; // cluster at tips
    const { inner, outer, width } = crescentSection(s);
    const wn = width / MAX_WIDTH;
    const wall = WALL_HALF * Math.sqrt(wn);
    const ridge = RIDGE_RATIO * width;
    const radial = new THREE.Vector2().subVectors(outer, inner);

    const at = (t: number, z: number) =>
      new THREE.Vector3(inner.x + radial.x * t, inner.y + radial.y * t, z);
    const facetZ = (sFacet: number) => wall + ridge * (0.8 * sFacet + 0.2 * Math.sin((sFacet * Math.PI) / 2));

    const fi: THREE.Vector3[] = [];
    const fo: THREE.Vector3[] = [];
    const bi: THREE.Vector3[] = [];
    const bo: THREE.Vector3[] = [];
    for (let j = 0; j <= across; j++) {
      const f = j / across; // 0 at wall, 1 at ridge
      const zi = facetZ(f);
      fi.push(at(0.5 * f, zi));
      bi.push(at(0.5 * f, -zi));
      fo.push(at(1 - 0.5 * f, zi));
      bo.push(at(1 - 0.5 * f, -zi));
    }
    frontIn.push(fi);
    frontOut.push(fo);
    backIn.push(bi);
    backOut.push(bo);

    // Slightly bulging, rounded side walls
    const dir = radial.lengthSq() > 1e-12 ? radial.clone().normalize() : new THREE.Vector2(outer.x, outer.y).normalize();
    const wi: THREE.Vector3[] = [];
    const wo: THREE.Vector3[] = [];
    for (let q = 0; q <= wallRows; q++) {
      const v = q / wallRows;
      const z = -wall + 2 * wall * v;
      const bulge = wall * 0.4 * Math.sin(v * Math.PI);
      wi.push(new THREE.Vector3(inner.x - dir.x * bulge, inner.y - dir.y * bulge, z));
      wo.push(new THREE.Vector3(outer.x + dir.x * bulge, outer.y + dir.y * bulge, z));
    }
    wallIn.push(wi);
    wallOut.push(wo);
  }

  const midS = crescentSection(0.5);
  const toOuter = new THREE.Vector3(midS.outer.x - midS.inner.x, midS.outer.y - midS.inner.y, 0).normalize();
  const geo = mergeStrips([
    stripGeometry(frontIn, new THREE.Vector3(0, 0, 1)),
    stripGeometry(frontOut, new THREE.Vector3(0, 0, 1)),
    stripGeometry(backIn, new THREE.Vector3(0, 0, -1)),
    stripGeometry(backOut, new THREE.Vector3(0, 0, -1)),
    stripGeometry(wallIn, toOuter.clone().negate()),
    stripGeometry(wallOut, toOuter),
  ]);

  // Centre the visual mass so the moon spins around its own middle
  geo.computeBoundingBox();
  const center = new THREE.Vector3();
  geo.boundingBox!.getCenter(center);
  geo.translate(-center.x, -center.y, 0);
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Power Star (Mushroom Kingdom)                                             */
/* -------------------------------------------------------------------------- */

const STAR_OUT = 1.28;
const STAR_IN = 0.7;
const STAR_DEPTH = 0.46;

function starRadius(theta: number): number {
  const k = (1 + Math.cos(5 * (theta - Math.PI / 2))) / 2;
  return STAR_IN + (STAR_OUT - STAR_IN) * Math.pow(k, 0.95);
}

/** Puffy, rounded classic Power Star body (single smooth closed surface). */
export function createPowerStarGeometry(around = 180, lat = 40): THREE.BufferGeometry {
  const positions: number[] = [0, 0, STAR_DEPTH];
  const indices: number[] = [];
  for (let v = 1; v < lat; v++) {
    const phi = (v / lat) * Math.PI;
    const k = Math.sin(phi);
    const z = STAR_DEPTH * Math.cos(phi);
    for (let j = 0; j < around; j++) {
      const th = (j / around) * Math.PI * 2;
      const r = starRadius(th) * k;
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
  // Ensure normals face outward (front pole should point +z)
  const n0 = geo.getAttribute('normal').getZ(0);
  if (n0 < 0) {
    const idx = geo.getIndex()!;
    for (let k = 0; k < idx.count; k += 3) {
      const t = idx.getX(k + 1);
      idx.setX(k + 1, idx.getX(k + 2));
      idx.setX(k + 2, t);
    }
    geo.computeVertexNormals();
  }
  return geo;
}

function starSurfaceZ(x: number, y: number): number {
  const th = Math.atan2(y, x);
  const k = Math.min(0.999, Math.hypot(x, y) / starRadius(th));
  return STAR_DEPTH * Math.sqrt(1 - k * k);
}

function createStarEyes(): THREE.Group {
  const group = new THREE.Group();
  const eyeGeo = new THREE.CapsuleGeometry(0.07, 0.17, 10, 18);
  eyeGeo.scale(0.85, 1, 0.42);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#111522',
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  });
  for (const side of [1, -1]) {
    for (const dx of [-0.17, 0.17]) {
      const y = 0.02;
      const z = starSurfaceZ(dx, y);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(dx, y, side * (z - 0.004));
      const tiltY = Math.atan2(dx, z * 2.2);
      eye.rotation.y = side === 1 ? tiltY : Math.PI - tiltY;
      group.add(eye);
    }
  }
  return group;
}

/* -------------------------------------------------------------------------- */
/*  Textures                                                                  */
/* -------------------------------------------------------------------------- */

/** Soft radial glow texture for the halo behind the moon. */
export function createHaloTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, `${innerHex}99`);
    grad.addColorStop(0.25, `${outerHex}77`);
    grad.addColorStop(0.55, `${outerHex}26`);
    grad.addColorStop(1.0, `${outerHex}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

/** Studio environment map: gives the facets real reflections (the key to the in-game look). */
export function createMoonEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const tex = pmrem.fromScene(room, 0.02).texture;
  room.dispose();
  pmrem.dispose();
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Materials                                                                 */
/* -------------------------------------------------------------------------- */

function createFresnelRimMaterial(glowHex: string, intensity: number, power: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(glowHex) },
      uIntensity: { value: intensity },
      uPower: { value: power },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uPower);
        float pulse = 0.9 + 0.1 * sin(uTime * 2.4);
        gl_FragColor = vec4(uColor * uIntensity * pulse, fresnel);
      }
    `,
  });
}

/**
 * Translucent "already collected" moon: glassy pale-blue shell, bright Fresnel
 * edges, faceted highlights and a slow shimmer band sweeping across.
 */
function createGhostCrystalMaterial(side: THREE.Side, alphaScale: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    uniforms: {
      uBaseColor: { value: new THREE.Color('#7FCBFF') },
      uRimColor: { value: new THREE.Color('#E6F8FF') },
      uDeepColor: { value: new THREE.Color('#2F7FE8') },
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

        vec3 L1 = normalize(vec3(0.5, 0.8, 0.6));
        vec3 L2 = normalize(vec3(-0.7, -0.3, 0.5));
        float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 60.0);
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 24.0) * 0.4;

        float band = 0.5 + 0.5 * sin(vLocalPos.x * 2.6 + vLocalPos.y * 1.6 - uTime * 1.8);
        float shimmer = smoothstep(0.82, 1.0, band) * 0.35;

        vec3 body = mix(uDeepColor, uBaseColor, 0.4 + 0.5 * ndotv);
        vec3 color = mix(body, uRimColor, fresnel);
        color += uRimColor * shimmer + vec3(1.0) * (spec1 * 1.2 + spec2);

        float alpha = clamp((0.2 + fresnel * 0.75 + spec1 * 0.6 + shimmer * 0.5) * uAlphaScale, 0.05, 0.95);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

function createMoonBodyMaterial(spec: OdysseyMoonSpec): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.baseHex),
    emissive: new THREE.Color(spec.emissiveHex),
    emissiveIntensity: spec.emissiveIntensity ?? 0.28,
    metalness: spec.metalness ?? 0.3,
    roughness: spec.roughness ?? 0.17,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
    specularIntensity: 1.0,
    specularColor: new THREE.Color('#ffffff'),
  });
}

/* -------------------------------------------------------------------------- */
/*  Rig                                                                       */
/* -------------------------------------------------------------------------- */

export interface BuiltMoonRig {
  root: THREE.Group;
  shaderMaterials: THREE.ShaderMaterial[];
  haloSprite: THREE.Sprite;
  dispose: () => void;
}

/**
 * Builds a complete glowing 3D Power Moon rig for any variant:
 * one of the 10 Kingdom moons, the translucent "already collected" moon,
 * the triple Multi Moon, or the Mushroom Kingdom Power Star.
 */
export function buildOdysseyMoonRig(spec: OdysseyMoonSpec, sharedGeometry?: THREE.BufferGeometry): BuiltMoonRig {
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

  const addSolid = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, rimIntensity = 0.55) => {
    const body = new THREE.Mesh(geometry, createMoonBodyMaterial(spec));
    parent.add(body);
    materials.push(body.material);
    const rimMat = createFresnelRimMaterial(spec.glowHex, rimIntensity, 2.6);
    const rim = new THREE.Mesh(geometry, rimMat);
    rim.scale.setScalar(1.01);
    parent.add(rim);
    materials.push(rimMat);
    shaderMaterials.push(rimMat);
  };

  const kind = spec.kind;

  if (kind === 'ghost') {
    const geometry = getMoonGeometry();
    const back = new THREE.Mesh(geometry, createGhostCrystalMaterial(THREE.BackSide, 0.5));
    back.renderOrder = 1;
    const front = new THREE.Mesh(geometry, createGhostCrystalMaterial(THREE.FrontSide, 1.0));
    front.renderOrder = 2;
    const rimMat = createFresnelRimMaterial('#CFF4FF', 0.9, 2.2);
    const rim = new THREE.Mesh(geometry, rimMat);
    rim.scale.setScalar(1.01);
    rim.renderOrder = 3;
    root.add(back, front, rim);
    for (const m of [back.material, front.material, rimMat] as THREE.ShaderMaterial[]) {
      materials.push(m);
      shaderMaterials.push(m);
    }
  } else if (kind === 'multi') {
    // Three moons stacked front-to-back, each peeking out of the previous one's crescent
    const geometry = getMoonGeometry();
    const layout = [
      { x: 0.62, y: 0.16, z: -0.36, s: 0.7, rz: -0.12 },
      { x: 0.1, y: 0.06, z: -0.1, s: 0.78, rz: -0.06 },
      { x: -0.42, y: -0.04, z: 0.18, s: 0.88, rz: 0 },
    ];
    for (const l of layout) {
      const g = new THREE.Group();
      g.position.set(l.x, l.y, l.z);
      g.scale.setScalar(l.s);
      g.rotation.z = l.rz;
      addSolid(g, geometry, 0.75);
      root.add(g);
    }
    root.scale.setScalar(0.95);
  } else if (kind === 'star') {
    const geometry = createPowerStarGeometry();
    ownedGeometries.push(geometry);
    addSolid(root, geometry, 0.6);
    const eyes = createStarEyes();
    root.add(eyes);
    eyes.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        if (!ownedGeometries.includes(o.geometry)) ownedGeometries.push(o.geometry);
        if (!materials.includes(o.material as THREE.Material)) materials.push(o.material as THREE.Material);
      }
    });
  } else {
    addSolid(root, getMoonGeometry());
  }

  // Volumetric glow behind the moon
  const haloTex = createHaloTexture(kind === 'ghost' ? '#E0F7FF' : spec.tintHex, kind === 'ghost' ? '#45B8FF' : spec.baseHex);
  textures.push(haloTex);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    opacity: kind === 'ghost' ? 0.45 : kind === 'multi' || kind === 'star' ? 0.85 : 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(haloMat);
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(4.4, 4.4, 1);
  haloSprite.position.set(0, 0, -1.1);

  const dispose = () => {
    for (const g of ownedGeometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { root, shaderMaterials, haloSprite, dispose };
}

/** Lighting tuned for faceted, environment-reflecting moons. */
export function addOdysseyLighting(scene: THREE.Scene, isDark: boolean): void {
  scene.add(new THREE.AmbientLight(isDark ? '#cfe0ff' : '#ffffff', isDark ? 0.25 : 0.35));
  scene.add(new THREE.HemisphereLight(isDark ? '#9cd0ff' : '#fffaf0', isDark ? '#1a2550' : '#8cc8ff', 0.45));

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
