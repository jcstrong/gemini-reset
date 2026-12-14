import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OdysseyMoonSpec } from './moons';

/** Sweep a rounded diamond between two arcs. The shared end vertices close
 * the horns without a flat cap or a stack of zero-area triangles. */
export function createOdysseyMoonGeometry(arcSegments = 120, facetSegments = 12): THREE.BufferGeometry {
  const rows = Math.max(12, Math.round(arcSegments));
  const cols = 4 * Math.max(5, Math.round(facetSegments * 0.75));
  const outer = 1.30, inner = 1.03, offset = 0.81;
  const xTip = (outer ** 2 - inner ** 2 + offset ** 2) / (2 * offset);
  const outerArc = Math.acos(-xTip / outer);
  const innerArc = Math.acos((offset - xTip) / inner);
  const vertices: number[] = [], indices: number[] = [];
  const ring = (i: number, j: number) => 1 + (i - 1) * cols + j % cols;
  const end = ring(rows, 0);
  for (let i = 0; i <= rows; i++) {
    const t = 2 * i / rows - 1;
    const ax = -outer * Math.cos(t * outerArc), ay = outer * Math.sin(t * outerArc);
    const bx = offset - inner * Math.cos(t * innerArc), by = inner * Math.sin(t * innerArc);
    if (!i || i === rows) {
      vertices.push(ax, ay, 0);
      continue;
    }
    const depth = 0.395 * Math.pow(1 - t * t, 0.86);
    for (let j = 0; j < cols; j++) {
      const angle = 2 * Math.PI * j / cols;
      const u = Math.cos(angle), v = Math.sin(angle);
      // A broad polished shoulder and a tighter highlight on the central spine.
      const f = 0.5 + 0.5 * u * (0.66 + 0.34 * Math.abs(u));
      const z = depth * v * (0.55 + 0.45 * Math.abs(v));
      vertices.push(ax + f * (bx - ax), ay + f * (by - ay), z);
      const a = ring(i, j), b = ring(i, j + 1);
      if (i === 1) indices.push(0, a, b);
      if (i === rows - 1) indices.push(a, end, b);
      else indices.push(a, a + cols, b, b, a + cols, b + cols);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.rotateZ(0.31);
  geo.center();
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const STAR_DEPTH = 0.43;

// Blend adjacent straight flanks near each corner, not a five-lobed flower.
function starRadius(theta: number): number {
  const step = Math.PI / 5;
  const flank = (angle: number) => {
    const a = Math.abs(Math.atan2(Math.sin(5 * angle), Math.cos(5 * angle))) / 5;
    return Math.sin(step) / (Math.sin(step - a) / 1.465 + Math.sin(a) / 0.69);
  };
  const a = theta - Math.PI / 2;
  let sum = 0;
  for (let i = -5; i <= 5; i++) sum += (6 - Math.abs(i)) * flank(a + i * 0.033);
  return sum / 36;
}

/** Puffy, rounded classic Power Star body (single smooth closed surface). */
export function createPowerStarGeometry(around = 180, lat = 40): THREE.BufferGeometry {
  const positions: number[] = [0, 0, STAR_DEPTH];
  const indices: number[] = [];
  for (let v = 1; v < lat; v++) {
    const phi = (v / lat) * Math.PI;
    const k = Math.pow(Math.sin(phi), 0.78);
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
  return STAR_DEPTH * Math.sqrt(1 - Math.pow(k, 2 / 0.78));
}

function createStarEyes(): THREE.Group {
  const group = new THREE.Group();
  const eyeGeo = new THREE.CapsuleGeometry(0.085, 0.23, 10, 18);
  eyeGeo.scale(0.83, 1, 0.65);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#050516',
    roughness: 0.28,
    envMapIntensity: 0.14,
    specularIntensity: 0.22,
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

        vec3 R = reflect(-V, N);
        float sweep = vLocalPos.x * 1.8 + vLocalPos.y * 1.1 + R.y * 0.55 - uTime * 0.85;
        float glint = smoothstep(0.96, 1.0, cos(sweep * 2.0));
        float plane = smoothstep(0.18, 0.24, R.y - R.x * 0.4);
        vec3 body = mix(uDeepColor, uBaseColor, 0.28 + 0.34 * plane + 0.28 * ndotv);
        vec3 color = mix(body, uRimColor, fresnel);
        color += uRimColor * glint * 0.45 + vec3(spec1 + spec2);
        float alpha = (0.23 + 0.16 * plane + fresnel * 0.64 + spec1 * 0.7 + glint * 0.18) * uAlphaScale;
        gl_FragColor = vec4(color, min(0.96, alpha));
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Palette colours are linear until the final display transform. Use studio
 * reflections in view space so small thumbnails keep the same contrast. */
function createMoonBodyMaterial(spec: OdysseyMoonSpec, intensity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      base: { value: new THREE.Color(spec.baseHex) },
      shade: { value: new THREE.Color(spec.accentHex) },
      glow: { value: new THREE.Color(spec.glowHex) },
      metal: { value: spec.metalness ?? 0.3 },
      gloss: { value: 20 / (spec.roughness ?? 0.17) },
      strength: { value: intensity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 n, eye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        n = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 base, shade, glow;
      uniform float metal, gloss, strength, uTime;
      varying vec3 n, eye;
      void main() {
        vec3 N = normalize(n), V = normalize(eye), R = reflect(-V, N);
        float facing = clamp(dot(N, V), 0.0, 1.0);
        float key = dot(N, normalize(vec3(-0.58, 0.76, 0.52)));
        float light = smoothstep(-0.55, 0.74, key);
        vec3 c = mix(shade * (0.74 - metal * 0.26), base, light);
        c = mix(c, glow, 0.32 * smoothstep(0.48, 1.0, key));
        float band = R.y - R.x * 0.28;
        float strip = smoothstep(0.44, 0.49, band) * (1.0 - smoothstep(0.49, 0.86, band));
        float spot = max(0.0, dot(R, normalize(vec3(-0.58, 0.64, 0.52))));
        float rim = pow(1.0 - facing, 2.5);
        c += glow * (strip * (0.14 + metal * 0.24) + 0.13 * pow(spot, 9.0));
        c += vec3(0.95) * pow(spot, gloss * 0.45);
        c += (glow + 0.25) * rim * strength * (1.0 + 0.08 * sin(uTime * 2.4));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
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
    const material = createMoonBodyMaterial(spec, rimIntensity);
    parent.add(new THREE.Mesh(geometry, material));
    materials.push(material);
    shaderMaterials.push(material);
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
    // Fan the horns apart. Keep the front moon proud of both rear shells.
    const geometry = getMoonGeometry();
    const layout = [
      { x: 0.61, y: 0.23, z: -0.46, s: 0.72, rz: -0.31 },
      { x: 0.03, y: 0.08, z: 0, s: 0.82, rz: -0.06 },
      { x: -0.57, y: -0.12, z: 0.52, s: 0.89, rz: 0.17 },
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
  haloSprite.renderOrder = -1;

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
