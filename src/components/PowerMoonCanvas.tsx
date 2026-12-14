import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OdysseyMoonSpec } from '@/src/lib/moons';
import {
  addOdysseyLighting,
  buildOdysseyMoonRig,
  moonPose,
  createOdysseyMoonGeometry,
  createBokehOrbTexture,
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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

    const sharedGeo = createOdysseyMoonGeometry(compact ? 104 : 136, compact ? 24 : 32);
    const pivot = new THREE.Group();
    scene.add(pivot);

    let currentRig: BuiltMoonRig | null = null;

    // Odyssey floating rainbow bokeh orbs + 4-point starburst sparkles
    const sparkleTex = createSparkleTexture();
    const bokehTex = createBokehOrbTexture();
    const rainbowMotePalette = [
      '#FFF36B',
      '#68F5FF',
      '#FF6BE8',
      '#6EFF8A',
      '#FF945E',
      '#FFFFFF',
    ].map((hex) => new THREE.Color(hex));
    const sparkleCount = compact ? 16 : 28;
    const sparkles: SparkleItem[] = [];
    const sparkleGroup = new THREE.Group();
    scene.add(sparkleGroup);

    for (let i = 0; i < sparkleCount; i++) {
      const isBokeh = i % 5 !== 0;
      const mat = new THREE.SpriteMaterial({
        map: isBokeh ? bokehTex : sparkleTex,
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const baseScale = isBokeh
        ? (compact ? 0.14 : 0.19) + Math.random() * 0.22
        : (compact ? 0.14 : 0.18) + Math.random() * 0.15;
      sprite.scale.set(baseScale, baseScale, 1);
      sparkleGroup.add(sprite);

      sparkles.push({
        sprite,
        baseAngle: (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.4,
        radius: 1.18 + Math.random() * 0.82,
        speed: (0.24 + Math.random() * 0.34) * (i % 2 === 0 ? 1 : -1),
        yOffset: (Math.random() - 0.5) * 2.4,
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
        if (s.isGhost) {
          item.sprite.material.color.copy(idx % 3 === 0 ? c2 : c1);
        } else if (idx % 5 === 0) {
          item.sprite.material.color.copy(c2);
        } else {
          item.sprite.material.color.copy(rainbowMotePalette[idx % rainbowMotePalette.length]);
        }
      });
    };

    // Interactive rotation & bounce state
    let rotY = moonPose(specRef.current);
    let idleTime = 0;
    let dragDistance = 0;
    let rotX = 0.08;
    let velY = 0;
    let velX = 0;
    let bounceTime = -1;
    let isDragging = false;
    let pointerMoved = false;
    let lastX = 0;
    let lastY = 0;

    const triggerBurst = () => {
      if (reducedMotion) return;
      bounceTime = 0;
      const triple = specRef.current.kind === 'multi';
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI * 0.8;
        const speed = (triple ? 4.5 : 3.4) + Math.random() * 2.4;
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

    let activeId: OdysseyMoonSpec['id'] | undefined;
    const rebuildMoon = (nextSpec: OdysseyMoonSpec, dark: boolean) => {
      setupLights(dark);
      canvas.style.filter = 'drop-shadow(0 3px 4px ' + (dark ? '#02082466' : '#23305d33') + ') ' +
        'drop-shadow(0 0 ' + (compact ? 6 : 10) + 'px ' + nextSpec.baseHex + (dark ? '66' : '42') + ')';
      if (currentRig?.raysSprite) {
        currentRig.raysSprite.material.opacity = dark ? 0.36 : 0.18;
      }
      if (activeId === nextSpec.id) return;
      const switching = activeId !== undefined;
      activeId = nextSpec.id;
      rotY = moonPose(nextSpec);
      rotX = 0.06;
      velY = velX = idleTime = 0;
      if (currentRig) {
        pivot.remove(currentRig.root);
        scene.remove(currentRig.haloSprite);
        if (currentRig.raysSprite) scene.remove(currentRig.raysSprite);
        currentRig.dispose();
      }
      currentRig = buildOdysseyMoonRig(nextSpec, sharedGeo, {
        prismaticAura: true,
        auraOpacity: dark ? 0.72 : 0.52,
      });
      scene.add(currentRig.haloSprite);
      if (currentRig.raysSprite) {
        currentRig.raysSprite.material.opacity = dark ? 0.36 : 0.18;
        scene.add(currentRig.raysSprite);
      }
      pivot.add(currentRig.root);
      updateSparkleColors(nextSpec);
      if (switching) triggerBurst();
    };
    rebuildMoonFnRef.current = rebuildMoon;
    rebuildMoon(specRef.current, isDarkRef.current);

    // Resize observer
    const handleResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Fit the shorter axis, even on a narrow split-screen or small modal.
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(35 * Math.PI / 360) / Math.min(1, camera.aspect)));
      camera.updateProjectionMatrix();
    };
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Pointer interaction: drag to spin, tap to bounce
    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      dragDistance = 0;
      velX = velY = 0;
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
      if (!isDragging || !e.isPrimary) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDistance += Math.hypot(dx, dy);
      if (dragDistance > 5) {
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
      if (!isDragging || !e.isPrimary) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (reducedMotion || e.type === 'pointercancel') velX = velY = 0;
      if (!pointerMoved && e.type === 'pointerup') {
        triggerBurst();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    let lastFrame = performance.now();
    let elapsed = 0;
    let rafId = 0;
    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(Math.max(0, now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      if (!reducedMotion) elapsed += dt;
      const kind = specRef.current.kind;
      const triple = kind === 'multi';
      const crystal = kind === 'ghost';
      if (!isDragging && !reducedMotion) {
        const frames = dt * 60;
        rotY += velY * frames;
        rotX = THREE.MathUtils.clamp(rotX + velX * frames, -0.75, 0.75);
        velY *= Math.pow(0.91, frames);
        velX *= Math.pow(0.87, frames);
        rotX = THREE.MathUtils.damp(rotX, 0.08, 3.4, dt);
        idleTime += dt;
        // Linger face-on, pass through the thin edge quickly. A trio rocks
        // gently instead so all three silhouettes remain visible at rest.
        const speed = crystal ? 0.51 : celebrateRef.current ? 0.9 : 0.7;
        const phase = idleTime * speed;
        if (triple) {
          const target = moonPose(specRef.current) + 0.12 * Math.sin(idleTime * 1.3);
          const delta = target - rotY;
          rotY += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-2.5 * dt));
        } else {
          rotY += speed * dt * (1 - 0.64 * Math.cos(phase * 2));
        }
      }

      // Mario-style squash & stretch bounce on tap / color switch
      let scaleX = 1;
      let scaleY = 1;
      let scaleZ = 1;
      let bounceLift = 0;
      if (bounceTime >= 0) {
        bounceTime += dt;
        const duration = triple ? 0.84 : 0.64;
        if (bounceTime < duration) {
          const p = bounceTime / duration;
          const damp = Math.exp(-5.2 * p);
          const osc = Math.sin(p * Math.PI * 3.2);
          scaleY = 1 + 0.18 * damp * osc;
          scaleX = 1 - 0.1 * damp * osc;
          scaleZ = scaleX;
          bounceLift = Math.sin(p * Math.PI) * (compact ? 0.15 : 0.22) * (1 - p * 0.3);
        } else {
          bounceTime = -1;
        }
      }

      const hoverY = Math.sin(elapsed * (crystal ? 1.38 : 1.86)) * (compact ? 0.07 : 0.1);
      pivot.rotation.z = Math.sin(elapsed * 1.55) * (triple ? 0.035 : 0.052);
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
        if (currentRig.crownGroup) {
          currentRig.crownGroup.position.y = 1.12 + Math.sin(elapsed * 2.4) * 0.055;
          currentRig.crownGroup.rotation.y = elapsed * 0.65;
        }
        const haloPulse = triple || celebrateRef.current
          ? 4.65 + Math.sin(elapsed * 3.2) * 0.32
          : 4.2 + Math.sin(elapsed * 1.8) * 0.18;
        currentRig.haloSprite.scale.set(haloPulse, haloPulse, 1);
        currentRig.haloSprite.position.y = pivot.position.y;
        if (currentRig.raysSprite) {
          currentRig.raysSprite.material.rotation = elapsed * 0.14;
          currentRig.raysSprite.position.y = pivot.position.y;
          const raysScale = haloPulse * 1.04;
          currentRig.raysSprite.scale.set(raysScale, raysScale, 1);
        }
      }

      // Animate floating Nintendo sparkles
      for (const sp of sparkles) {
        if (sp.burstLife > 0) {
          sp.burstLife -= dt;
          sp.sprite.position.addScaledVector(sp.burstVel, dt);
          sp.burstVel.multiplyScalar(Math.pow(0.955, dt * 60));
          sp.burstVel.y -= dt * 1.3;
          const alpha = Math.max(0, Math.min(1, sp.burstLife * 1.25));
          sp.sprite.material.opacity = alpha;
          const sc = sp.baseScale * (0.7 + alpha * 0.9);
          sp.sprite.scale.set(sc, sc, 1);
        } else {
          const speedBoost = crystal ? 0.7 : triple ? 1.65 : celebrateRef.current ? 1.3 : 1.0;
          const angle = sp.baseAngle + elapsed * sp.speed * speedBoost;
          const rad = sp.radius * (celebrateRef.current ? 1.08 : 1.0);
          sp.sprite.position.set(
            Math.cos(angle) * rad,
            sp.yOffset + Math.sin(elapsed * 1.6 + sp.phase) * sp.yAmp + hoverY * 0.5,
            Math.sin(angle) * rad * 0.55
          );
          const twinkle = 0.08 + 0.92 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * (2.7 + sp.speed) + sp.phase), 4);
          sp.sprite.material.rotation = sp.phase * 0.2 + elapsed * sp.speed;
          sp.sprite.material.opacity = (celebrateRef.current ? 0.95 : 0.72) * twinkle;
          const sc = sp.baseScale * (0.65 + 0.55 * twinkle);
          sp.sprite.scale.set(sc, sc, 1);
        }
      }

      renderer.render(scene, camera);
    };

    // Suspend rendering when the stage leaves the viewport.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !rafId) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(animate);
      } else if (!entry.isIntersecting) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    visibility.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      visibility.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      if (currentRig) {
        if (currentRig.raysSprite) scene.remove(currentRig.raysSprite);
        currentRig.dispose();
      }
      sharedGeo.dispose();
      sparkleTex.dispose();
      bokehTex.dispose();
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
            <radialGradient id={`fallback-${spec.id}`} cx="62%" cy="34%" r="72%">
              <stop offset="0%" stopColor={spec.tintHex} />
              <stop offset="55%" stopColor={spec.baseHex} />
              <stop offset="100%" stopColor={spec.accentHex} />
            </radialGradient>
            <linearGradient id={`fallback-eye-${spec.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="28%" stopColor="#1E2D4A" />
              <stop offset="72%" stopColor="#1B56E8" />
              <stop offset="100%" stopColor="#0E2866" />
            </linearGradient>
          </defs>
          <path
            d="M78 36C125 22 174 56 176 108C178 156 138 190 90 184C64 181 44 164 34 142C66 150 96 126 98 92C100 68 90 48 78 36Z"
            fill={`url(#fallback-${spec.id})`}
            fillOpacity={spec.isGhost ? 0.55 : 0.98}
            stroke={spec.glowHex}
            strokeWidth="3"
          />
          <circle cx="71" cy="34" r="14" fill={`url(#fallback-${spec.id})`} fillOpacity={spec.isGhost ? 0.55 : 0.98} />
          <circle cx="31" cy="136" r="14" fill={`url(#fallback-${spec.id})`} fillOpacity={spec.isGhost ? 0.55 : 0.98} />
          <rect x="102" y="92" width="12" height="36" rx="6" fill={`url(#fallback-eye-${spec.id})`} fillOpacity={spec.isGhost ? 0.65 : 1} />
          <rect x="128" y="93" width="12" height="36" rx="6" fill={`url(#fallback-eye-${spec.id})`} fillOpacity={spec.isGhost ? 0.65 : 1} />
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
