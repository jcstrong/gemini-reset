import * as THREE from 'three';
import { ALL_MOON_VARIANTS, type MoonVariantId } from './moons';
import {
  addOdysseyLighting,
  buildOdysseyMoonRig,
  moonPose,
  createOdysseyMoonGeometry,
} from './threeMoon';

let cachedThumbnails: Record<MoonVariantId, string> | null = null;

/**
 * Renders crisp transparent 3D thumbnails for all 10 Kingdom colors plus the
 * collected (ghost) moon, the Multi Moon and the Power Star using ONE brief offscreen WebGLRenderer pass (immediately disposed).
 */
export function getMoonThumbnails(): Record<MoonVariantId, string> | null {
  if (cachedThumbnails) return cachedThumbnails;
  if (typeof document === 'undefined') return null;

  let renderer: THREE.WebGLRenderer | undefined;
  let sharedGeo: THREE.BufferGeometry | undefined;
  try {
    const size = 192;
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 0.04, 5.4);
    camera.lookAt(0, 0, 0);

    sharedGeo = createOdysseyMoonGeometry(96, 28);
    const specs = ALL_MOON_VARIANTS;
    const result = {} as Record<MoonVariantId, string>;

    for (const spec of specs) {
      const scene = new THREE.Scene();
      addOdysseyLighting(scene, true);

      const rig = buildOdysseyMoonRig(spec, sharedGeo, {
        prismaticAura: true,
        auraOpacity: 0.42,
      });
      rig.root.rotation.y = moonPose(spec);
      rig.root.rotation.x = 0.06;
      rig.root.scale.multiplyScalar(spec.kind === 'multi' ? 0.96 : 1.04);
      rig.haloSprite.material.opacity *= 0.2;
      scene.add(rig.haloSprite);
      scene.add(rig.root);

      try {
        renderer.render(scene, camera);
        result[spec.id] = renderer.domElement.toDataURL('image/png');
      } finally {
        rig.dispose();
      }
    }

    cachedThumbnails = result;
    return cachedThumbnails;
  } catch {
    return null;
  } finally {
    sharedGeo?.dispose();
    renderer?.dispose();
  }
}
