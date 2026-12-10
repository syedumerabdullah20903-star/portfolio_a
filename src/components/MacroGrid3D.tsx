import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../hooks/useScrollAnimations';
import { detectSoftwareWebGL, hasWebGLSupport, requestScrollTriggerRefresh, useViewportCanvas } from '../utils/webgl';
import { SceneLifecycle } from './SceneLifecycle';
import { PostProcessingErrorBoundary, WebGLErrorBoundary } from './WebGLErrorBoundary';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const GRID_SEGMENTS = 32;
const GRID_SIZE = 5.4;

const _troughColor = new THREE.Color('#0F766E');
const _midColor = new THREE.Color('#14B8A6');
const _crestColor = new THREE.Color('#00FFA3');
const _workColor = new THREE.Color();

interface MacroScrollState {
  amplitude: number;
  orbitAngle: number;
}

function MacroWaveScene({
  scrollStateRef,
  isMobile,
  isSoftwareGl,
  reducedMotion,
  onContextLost,
  glRef,
}: {
  scrollStateRef: React.MutableRefObject<MacroScrollState>;
  isMobile: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  onContextLost: (lost: boolean) => void;
  glRef: React.MutableRefObject<THREE.WebGLRenderer | null>;
}) {
  const { camera, size } = useThree();
  const wireGeoRef = useRef<THREE.PlaneGeometry>(null);
  const pointsGeoRef = useRef<THREE.BufferGeometry>(null);
  const smoothAmpRef = useRef(0.32);

  const { planeGeometry, pointsGeometry, baseXY } = useMemo(() => {
    const segments = isMobile ? 24 : GRID_SEGMENTS;
    const plane = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, segments, segments);
    const pos = plane.attributes.position;
    const count = pos.count;
    const xy = new Float32Array(count * 2);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      xy[i * 2] = pos.getX(i);
      xy[i * 2 + 1] = pos.getY(i);
      colors[i * 3] = 0.08;
      colors[i * 3 + 1] = 0.72;
      colors[i * 3 + 2] = 0.65;
    }

    plane.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pts = new THREE.BufferGeometry();
    pts.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(pos.array as Float32Array), 3)
    );
    pts.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));

    return { planeGeometry: plane, pointsGeometry: pts, baseXY: xy };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      planeGeometry.dispose();
      pointsGeometry.dispose();
    };
  }, [planeGeometry, pointsGeometry]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = reducedMotion ? 0.5 : clock.getElapsedTime();

    const targetAmp = scrollStateRef.current.amplitude;
    smoothAmpRef.current = THREE.MathUtils.damp(smoothAmpRef.current, targetAmp, 4.5, dt);
    const amp = smoothAmpRef.current;

    const planePos = wireGeoRef.current?.attributes.position as THREE.BufferAttribute | undefined;
    const planeCol = wireGeoRef.current?.attributes.color as THREE.BufferAttribute | undefined;
    const ptsPos = pointsGeoRef.current?.attributes.position as THREE.BufferAttribute | undefined;
    const ptsCol = pointsGeoRef.current?.attributes.color as THREE.BufferAttribute | undefined;

    if (planePos && planeCol && ptsPos && ptsCol) {
      const count = planePos.count;
      for (let i = 0; i < count; i++) {
        const x = baseXY[i * 2];
        const y = baseXY[i * 2 + 1];

        // Layered sine/cosine surface waves modeling macro inflation & GDP cycles
        const wave1 = Math.sin(x * 1.15 + t * 1.1) * Math.cos(y * 1.05 - t * 0.8);
        const wave2 = Math.sin((x + y) * 0.85 - t * 0.65) * 0.5;
        const z = (wave1 + wave2) * amp;

        planePos.setZ(i, z);
        ptsPos.setZ(i, z + 0.012);

        const norm = THREE.MathUtils.clamp((z / Math.max(amp * 1.4, 0.01) + 1) * 0.5, 0, 1);
        if (norm < 0.5) {
          _workColor.copy(_troughColor).lerp(_midColor, norm * 2);
        } else {
          _workColor.copy(_midColor).lerp(_crestColor, (norm - 0.5) * 2);
        }

        planeCol.setXYZ(i, _workColor.r, _workColor.g, _workColor.b);
        ptsCol.setXYZ(i, _workColor.r, _workColor.g, _workColor.b);
      }

      planePos.needsUpdate = true;
      planeCol.needsUpdate = true;
      ptsPos.needsUpdate = true;
      ptsCol.needsUpdate = true;
    }

    // Slow camera orbit driven by scroll, scaled smoothly to container aspect
    const aspect = size.height > 0 ? size.width / size.height : 1.2;
    const radius = aspect < 0.95 ? 6.2 : aspect < 1.15 ? 5.65 : 5.2;
    const orbit = scrollStateRef.current.orbitAngle + (reducedMotion ? 0 : t * 0.06);
    const targetCamX = Math.sin(orbit) * radius;
    const targetCamZ = Math.cos(orbit) * radius;
    const targetCamY = (aspect < 0.95 ? 2.95 : 2.65) + Math.sin(orbit * 0.5) * 0.25;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.5, dt);
    camera.lookAt(0, -0.15, 0);
  });

  return (
    <>
      <SceneLifecycle onContextLost={onContextLost} glRef={glRef} />

      <ambientLight intensity={0.4} color="#94A3B8" />
      <pointLight position={[2.5, 3.5, 2.5]} intensity={1.8} color="#00FFA3" />
      <pointLight position={[-2.5, 1.5, -2]} intensity={1.2} color="#06B6D4" />

      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
        <mesh>
          <primitive object={planeGeometry} ref={wireGeoRef} attach="geometry" />
          <meshBasicMaterial
            vertexColors
            wireframe
            transparent
            opacity={0.42}
            toneMapped={false}
          />
        </mesh>

        <points>
          <primitive object={pointsGeometry} ref={pointsGeoRef} attach="geometry" />
          <pointsMaterial
            vertexColors
            size={isMobile ? 0.055 : 0.06}
            sizeAttenuation
            transparent
            opacity={0.95}
            toneMapped={false}
          />
        </points>
      </group>

      {!isSoftwareGl && (
        <PostProcessingErrorBoundary contextName="MacroGrid3D">
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              levels={isMobile ? 4 : 6}
              luminanceThreshold={0.85}
              luminanceSmoothing={0.25}
              intensity={0.9}
            />
          </EffectComposer>
        </PostProcessingErrorBoundary>
      )}
    </>
  );
}

export function MacroGrid3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollStateRef = useRef<MacroScrollState>({
    amplitude: 0.28,
    orbitAngle: -0.45,
  });

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglAvailable] = useState(() => hasWebGLSupport());
  const [isSoftwareGl] = useState(() => detectSoftwareWebGL());
  const { isNearViewport, contextLost, setContextLost, glRef } = useViewportCanvas(sectionRef);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener('resize', onResize);
    setReducedMotion(prefersReducedMotion());
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !sectionRef.current) return;
    if (prefersReducedMotion()) {
      scrollStateRef.current = { amplitude: 0.42, orbitAngle: 0.2 };
      return;
    }

    const mm = gsap.matchMedia(sectionRef);

    // Unified 3D wave amplitude & camera orbit choreography across all viewports
    mm.add('(min-width: 0px)', () => {
      scrollStateRef.current = { amplitude: 0.2, orbitAngle: -0.6 };

      gsap.to(scrollStateRef.current, {
        amplitude: 0.72,
        orbitAngle: 0.85,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });
    });

    mm.add('(min-width: 768px)', () => {
      const title = sectionRef.current?.querySelector('[data-macro-title]');
      const lines = sectionRef.current?.querySelectorAll('[data-macro-line]');
      if (title) {
        gsap.fromTo(
          title,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: title, start: 'top 88%', once: true },
          }
        );
      }
      if (lines && lines.length > 0) {
        gsap.fromTo(
          lines,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 80%', once: true },
          }
        );
      }
    });

    mm.add('(max-width: 767px)', () => {
      const mobileEls = sectionRef.current?.querySelectorAll('[data-macro-title], [data-macro-line]');
      if (mobileEls && mobileEls.length > 0) {
        gsap.fromTo(
          mobileEls,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 90%', once: true },
          }
        );
      }
    });

    requestScrollTriggerRefresh();

    return () => {
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="macroeconomic-dynamics"
      aria-labelledby="macro-dynamics-heading"
      className="flex min-h-[100dvh] items-center bg-transparent py-12 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto flex flex-col items-stretch gap-6 lg:flex-row-reverse lg:items-center lg:gap-12">
          {/* 3D Surface / Wave Grid (Top 50dvh on mobile, Right 50% on desktop) */}
          <div className="relative z-0 h-[50dvh] min-h-[280px] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#05080F] shadow-2xl touch-pan-y dark:border-white/10 sm:h-[380px] lg:h-[480px] lg:w-1/2">
            {webglAvailable && isNearViewport ? (
              <WebGLErrorBoundary
                contextName="MacroGrid3D"
                fallback={
                  <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-teal-400">
                    3D Macroeconomic Surface
                  </div>
                }
              >
                <Canvas
                  dpr={isSoftwareGl ? 1 : [1, 1.5]}
                  camera={{ position: [-2.6, 2.65, 4.5], fov: 42, near: 0.1, far: 40 }}
                  style={{ touchAction: 'pan-y' }}
                  gl={{ antialias: !isSoftwareGl && !isMobile, powerPreference: 'high-performance' }}
                  onCreated={({ gl }) => {
                    if (!gl.getContext()) setContextLost(true);
                  }}
                >
                  <color attach="background" args={['#05080F']} />
                  <MacroWaveScene
                    scrollStateRef={scrollStateRef}
                    isMobile={isMobile}
                    isSoftwareGl={isSoftwareGl}
                    reducedMotion={reducedMotion}
                    onContextLost={setContextLost}
                    glRef={glRef}
                  />
                </Canvas>
              </WebGLErrorBoundary>
            ) : (
              <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-teal-400">
                3D Macroeconomic Surface
              </div>
            )}

            {webglAvailable && contextLost && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#05080F]/95 p-6 font-mono text-xs text-teal-400">
                3D Macroeconomic Surface
              </div>
            )}
          </div>

          {/* Text Content (Bottom on mobile, Left 50% on desktop) */}
          <div className="relative z-10 flex w-full flex-col justify-center rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-black/50 sm:p-9 lg:w-1/2 lg:backdrop-blur-xl dark:lg:bg-white/[0.03]">
            <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
              Macroeconomic Dynamics
            </p>
            <h2
              id="macro-dynamics-heading"
              data-macro-title
              className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
            >
              Macroeconomic Analysis
            </h2>
            <div className="mt-6 space-y-4">
              <p
                data-macro-line
                className="text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
              >
                Analyzing market fluctuations, inflation, and economic growth trends.
              </p>
              <p
                data-macro-line
                className="text-sm leading-relaxed text-slate-600 dark:text-slate-400"
              >
                Built on BS Economics &amp; Finance training at Minhaj University Lahore,
                evaluating macroeconomic indicators, monetary shifts, and aggregate banking
                conditions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
