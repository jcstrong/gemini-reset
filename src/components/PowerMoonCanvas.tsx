import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OdysseyMoonSpec } from '@/src/lib/moons';
import {
  addOdysseyLighting,
  buildOdysseyMoonRig,
  createMoonEnvironment,
  createOdysseyMoonGeometry,
  createSparkleTexture,
  type BuiltMoonRig,
} from '@/src/lib/threeMoon';

interface PowerMoonCanvasProps {
  spec: OdysseyMoonSpec;
  isDark: boolean;
  /** Larger celebratory burst when a reset landed today (or in preview) */
  celebrate?: boolean;
  /** Compact mode for the detail modal */
  compact?: boolean;
  ariaLabel: string;
  className?: string;
}

interface SparkleItem {
  sprite: THREE.Sprite;
  baseAngle: number;
  radius: number;
  speed: number;
  yOffset: number;
  yAmp: number;
  phase: number;
  baseScale: number;
  burstVel: THREE.Vector3;
  burstLife: number;
}

export function PowerMoonCanvas({
  spec,
  isDark,
  celebrate = false,
  compact = false,
  ariaLabel,
  className = '',
}: PowerMoonCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs for mutable animation/interaction state without recreating WebGL context
  const specRef = useRef(spec);
  const isDarkRef = useRef(isDark);
  const celebrateRef = useRef(celebrate);

  const rebuildMoonFnRef = useRef<((nextSpec: OdysseyMoonSpec, dark: boolean) => void) | null>(
    null
  );
  const triggerBurstFnRef = useRef<(() => void) | null>(null);

  specRef.current = spec;
  isDarkRef.current = isDark;
  celebrateRef.current = celebrate;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // Neutral tone mapping keeps the saturated Kingdom hues (ACES washes yellow out)
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const envTexture = createMoonEnvironment(renderer);
    scene.environment = envTexture;
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
    camera.position.set(0, 0.05, compact ? 5.3 : 5.65);
    camera.lookAt(0, 0, 0);

    const lightGroup = new THREE.Group();
    scene.add(lightGroup);

    const setupLights = (dark: boolean) => {
      while (lightGroup.children.length > 0) {
        lightGroup.remove(lightGroup.children[0]);
      }
      const tempScene = new THREE.Scene();
      addOdysseyLighting(tempScene, dark);
      while (tempScene.children.length > 0) {
        lightGroup.add(tempScene.children[0]);
      }
    };
    setupLights(isDarkRef.current);

    const sharedGeo = createOdysseyMoonGeometry(compact ? 100 : 140, compact ? 12 : 15);
    const pivot = new THREE.Group();
    scene.add(pivot);

    let currentRig: BuiltMoonRig | null = null;

    // Sparkle system
    const sparkleTex = createSparkleTexture();
    const sparkleCount = compact ? 14 : 26;
    const sparkles: SparkleItem[] = [];
    const sparkleGroup = new THREE.Group();
    scene.add(sparkleGroup);

    for (let i = 0; i < sparkleCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: sparkleTex,
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const baseScale = (compact ? 0.14 : 0.18) + Math.random() * 0.16;
      sprite.scale.set(baseScale, baseScale, 1);
      sparkleGroup.add(sprite);

      sparkles.push({
        sprite,
        baseAngle: (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.4,
        radius: 1.55 + Math.random() * 0.95,
        speed: (0.28 + Math.random() * 0.36) * (i % 2 === 0 ? 1 : -1),
        yOffset: (Math.random() - 0.5) * 1.9,
        yAmp: 0.18 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        baseScale,
        burstVel: new THREE.Vector3(),
        burstLife: 0,
      });
    }

    const updateSparkleColors = (s: OdysseyMoonSpec) => {
      const c1 = new THREE.Color(s.isGhost ? '#D6F6FF' : s.glowHex);
      const c2 = new THREE.Color('#ffffff');
      sparkles.forEach((item, idx) => {
        item.sprite.material.color.copy(idx % 3 === 0 ? c2 : c1);
      });
    };

    // Interactive rotation & bounce state
    let rotY = -0.26;
    let rotX = 0.08;
    let velY = 0;
    let velX = 0;
    let bounceTime = -1;
    let isDragging = false;
    let pointerMoved = false;
    let lastX = 0;
    let lastY = 0;

    const triggerBurst = () => {
      bounceTime = 0;
      velY += 0.14;
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI * 0.8;
        const speed = 2.2 + Math.random() * 2.4;
        sp.sprite.position.set(0, 0, 0.2);
        sp.burstVel.set(
          Math.cos(theta) * Math.cos(phi) * speed,
          Math.sin(phi) * speed + 0.6,
          Math.sin(theta) * Math.cos(phi) * speed * 0.6
        );
        sp.burstLife = 0.85 + Math.random() * 0.45;
      }
    };
    triggerBurstFnRef.current = triggerBurst;

    const rebuildMoon = (nextSpec: OdysseyMoonSpec, dark: boolean) => {
      setupLights(dark);
      if (currentRig) {
        pivot.remove(currentRig.root);
        scene.remove(currentRig.haloSprite);
        currentRig.dispose();
      }
      currentRig = buildOdysseyMoonRig(nextSpec, sharedGeo);
      scene.add(currentRig.haloSprite);
      pivot.add(currentRig.root);
      updateSparkleColors(nextSpec);
      triggerBurst();
    };
    rebuildMoonFnRef.current = rebuildMoon;
    rebuildMoon(specRef.current, isDarkRef.current);

    // Resize observer
    const handleResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Pointer interaction: drag to spin, tap to bounce
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) {
        pointerMoved = true;
      }
      lastX = e.clientX;
      lastY = e.clientY;

      velY = dx * 0.012;
      velX = dy * 0.008;
      rotY += velY;
      rotX = Math.max(-0.75, Math.min(0.75, rotX + velX));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (!pointerMoved) {
        triggerBurst();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Smooth idle spin + inertia damping
      const idleSpin = reducedMotion ? 0 : celebrateRef.current ? 0.85 : 0.42;
      if (!isDragging) {
        rotY += idleSpin * dt + velY;
        rotX += velX;
        velY *= 0.93;
        velX *= 0.9;
        // Gently ease X tilt back to flattering upright angle
        rotX += (0.08 - rotX) * 0.04;
      }

      // Mario-style squash & stretch bounce on tap / color switch
      let scaleX = 1;
      let scaleY = 1;
      let scaleZ = 1;
      let bounceLift = 0;
      if (bounceTime >= 0) {
        bounceTime += dt;
        const duration = 0.68;
        if (bounceTime < duration) {
          const p = bounceTime / duration;
          const damp = Math.exp(-5.2 * p);
          const osc = Math.sin(p * Math.PI * 3.2);
          scaleY = 1 + 0.18 * damp * osc;
          scaleX = 1 - 0.1 * damp * osc;
          scaleZ = scaleX;
          bounceLift = Math.sin(p * Math.PI) * 0.26 * (1 - p * 0.3);
        } else {
          bounceTime = -1;
        }
      }

      const hoverY = reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.11;
      pivot.position.y = hoverY + bounceLift;
      pivot.rotation.y = rotY;
      pivot.rotation.x = rotX;
      pivot.scale.set(scaleX, scaleY, scaleZ);

      if (currentRig) {
        for (const mat of currentRig.shaderMaterials) {
          if (mat.uniforms.uTime) {
            mat.uniforms.uTime.value = elapsed;
          }
        }
        const haloPulse = celebrateRef.current
          ? 4.75 + Math.sin(elapsed * 3.2) * 0.35
          : 4.3 + Math.sin(elapsed * 1.8) * 0.18;
        currentRig.haloSprite.scale.set(haloPulse, haloPulse, 1);
        currentRig.haloSprite.position.y = pivot.position.y;
      }

      // Animate floating Nintendo sparkles
      for (const sp of sparkles) {
        if (sp.burstLife > 0) {
          sp.burstLife -= dt;
          sp.sprite.position.addScaledVector(sp.burstVel, dt);
          sp.burstVel.multiplyScalar(0.95);
          const alpha = Math.max(0, Math.min(1, sp.burstLife * 1.25));
          sp.sprite.material.opacity = alpha;
          const sc = sp.baseScale * (0.7 + alpha * 0.9);
          sp.sprite.scale.set(sc, sc, 1);
        } else {
          const speedBoost = celebrateRef.current ? 1.55 : 1.0;
          const angle = sp.baseAngle + elapsed * sp.speed * speedBoost;
          const rad = sp.radius * (celebrateRef.current ? 1.08 : 1.0);
          sp.sprite.position.set(
            Math.cos(angle) * rad,
            sp.yOffset + Math.sin(elapsed * 1.6 + sp.phase) * sp.yAmp + hoverY * 0.5,
            Math.sin(angle) * rad * 0.55
          );
          const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 3.4 + sp.phase), 2);
          sp.sprite.material.opacity = (celebrateRef.current ? 0.95 : 0.72) * twinkle;
          const sc = sp.baseScale * (0.65 + 0.55 * twinkle);
          sp.sprite.scale.set(sc, sc, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      if (currentRig) {
        currentRig.dispose();
      }
      sharedGeo.dispose();
      envTexture.dispose();
      sparkleTex.dispose();
      sparkles.forEach((s) => s.sprite.material.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      rebuildMoonFnRef.current = null;
      triggerBurstFnRef.current = null;
    };
  }, [compact]);

  // Swap moon material/color or lighting smoothly without recreating WebGL context
  useEffect(() => {
    if (rebuildMoonFnRef.current) {
      rebuildMoonFnRef.current(spec, isDark);
    }
  }, [spec, isDark]);

  // Trigger extra celebration burst when celebrate toggles on
  useEffect(() => {
    if (celebrate && triggerBurstFnRef.current) {
      triggerBurstFnRef.current();
    }
  }, [celebrate]);

  if (webglFailed) {
    // Graceful luminous SVG fallback if WebGL is unavailable
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className={`flex items-center justify-center select-none ${className}`}
      >
        <svg viewBox="0 0 200 200" className="w-56 h-56 drop-shadow-2xl animate-float-slow">
          <defs>
            <radialGradient id={`fallback-${spec.id}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={spec.tintHex} />
              <stop offset="55%" stopColor={spec.baseHex} />
              <stop offset="100%" stopColor={spec.accentHex} />
            </radialGradient>
          </defs>
          <path
            d="M126 32C82 32 46 68 46 112C46 156 82 192 126 192C146 192 164 184 178 171C140 176 105 147 105 110C105 73 136 44 174 48C160 38 144 32 126 32Z"
            fill={`url(#fallback-${spec.id})`}
            fillOpacity={spec.isGhost ? 0.55 : 0.96}
            stroke={spec.glowHex}
            strokeWidth="3"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={`relative cursor-grab active:cursor-grabbing select-none ${className}`}
    />
  );
}
