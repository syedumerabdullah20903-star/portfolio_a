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

interface BarSpec {
  x: number;
  z: number;
  height: number;
  color: string;
  emissive: string;
}

const BAR_SPECS: readonly BarSpec[] = (() => {
  const specs: BarSpec[] = [];
  const heights = [
    [0.55, 0.8, 1.05, 1.3],
    [0.75, 1.15, 1.45, 1.8],
    [1.0, 1.4, 1.9, 2.25],
    [1.35, 1.75, 2.15, 2.65],
  ];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const h = heights[row][col];
      const isTopTier = row >= 2 && col >= 2;
      specs.push({
        x: (col - 1.5) * 0.72,
        z: (row - 1.5) * 0.72,
        height: h,
        color: isTopTier ? '#00FFA3' : '#14B8A6',
        emissive: isTopTier ? '#00FFA3' : '#10B981',
      });
    }
  }
  return specs;
})();

function BarGridScene({
  barHeightsRef,
  isMobile,
  isSoftwareGl,
  reducedMotion,
  onContextLost,
  glRef,
}: {
  barHeightsRef: React.MutableRefObject<number[]>;
  isMobile: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  onContextLost: (lost: boolean) => void;
  glRef: React.MutableRefObject<THREE.WebGLRenderer | null>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const barRefs = useRef<Array<THREE.Mesh | null>>([]);
  const capRefs = useRef<Array<THREE.Mesh | null>>([]);
  const { camera, size } = useThree();

  const floorGridGeo = useMemo(() => {
    const lines: number[] = [];
    const extent = 1.85;
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const pos = -extent + (i * (extent * 2)) / steps;
      lines.push(-extent, 0, pos, extent, 0, pos);
      lines.push(pos, 0, -extent, pos, 0, extent);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      floorGridGeo.dispose();
    };
  }, [floorGridGeo]);

  // Adapt camera distance smoothly for narrow portrait vs wide landscape containers
  useEffect(() => {
    const aspect = size.height > 0 ? size.width / size.height : 1.2;
    const dist = aspect < 0.95 ? 5.9 : aspect < 1.15 ? 5.3 : 4.9;
    camera.position.set(0, 2.35, dist);
    camera.lookAt(0, 0.05, 0);
  }, [camera, size.width, size.height]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.18 + 0.48;
    }

    for (let i = 0; i < BAR_SPECS.length; i++) {
      const mesh = barRefs.current[i];
      const cap = capRefs.current[i];
      const targetProgress = barHeightsRef.current[i] ?? 1;
      const fullH = BAR_SPECS[i].height;
      const h = Math.max(0.02, fullH * targetProgress);

      if (mesh) {
        const nextScaleY = THREE.MathUtils.damp(mesh.scale.y, h, 8, dt);
        mesh.scale.y = nextScaleY;
        mesh.position.y = nextScaleY * 0.5;
        if (cap) {
          cap.position.y = nextScaleY + 0.015;
          cap.visible = targetProgress > 0.05;
        }
      }
    }
  });

  return (
    <>
      <SceneLifecycle onContextLost={onContextLost} glRef={glRef} />

      <ambientLight intensity={0.4} color="#94A3B8" />
      <pointLight position={[2, 4, 3]} intensity={2.2} color="#00FFA3" />
      <pointLight position={[-3, 2, -2]} intensity={1.2} color="#14B8A6" />
      <directionalLight position={[0, 6, 4]} intensity={0.9} color="#FFFFFF" />

      <group ref={groupRef} position={[0, -0.95, 0]} rotation={[0, 0.48, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[4.2, 4.2]} />
          <meshStandardMaterial color="#05080F" roughness={0.65} metalness={0.35} />
        </mesh>

        <lineSegments geometry={floorGridGeo}>
          <lineBasicMaterial color="#14B8A6" transparent opacity={0.28} />
        </lineSegments>

        {BAR_SPECS.map((bar, idx) => (
          <group key={`${bar.x}-${bar.z}`} position={[bar.x, 0, bar.z]}>
            <mesh
              ref={(el) => {
                barRefs.current[idx] = el;
              }}
              position={[0, 0.01, 0]}
              scale={[1, 0.02, 1]}
            >
              <boxGeometry args={[0.42, 1, 0.42]} />
              <meshPhysicalMaterial
                color={bar.color}
                emissive={bar.emissive}
                emissiveIntensity={0.45}
                roughness={0.18}
                metalness={0.25}
                transparent
                opacity={0.78}
                clearcoat={0.9}
              />
            </mesh>

            <mesh
              ref={(el) => {
                capRefs.current[idx] = el;
              }}
              position={[0, 0.03, 0]}
            >
              <boxGeometry args={[0.43, 0.03, 0.43]} />
              <meshBasicMaterial color="#00FFA3" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {!isSoftwareGl && (
        <PostProcessingErrorBoundary contextName="BarChart3D">
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              levels={isMobile ? 4 : 6}
              luminanceThreshold={0.9}
              luminanceSmoothing={0.25}
              intensity={1.0}
            />
          </EffectComposer>
        </PostProcessingErrorBoundary>
      )}
    </>
  );
}

export function BarChart3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const barHeightsRef = useRef<number[]>(BAR_SPECS.map(() => 0));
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

    const rm = prefersReducedMotion();
    setReducedMotion(rm);
    if (rm) {
      barHeightsRef.current = BAR_SPECS.map(() => 1);
    }

    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !sectionRef.current || prefersReducedMotion()) {
      barHeightsRef.current = BAR_SPECS.map(() => 1);
      return;
    }

    const mm = gsap.matchMedia(sectionRef);

    const animateBars = (staggerStep: number, duration: number, start: string) => {
      const proxies = BAR_SPECS.map((_, idx) => ({ val: 0, idx }));
      barHeightsRef.current = BAR_SPECS.map(() => 0);

      gsap.to(proxies, {
        val: 1,
        duration,
        stagger: staggerStep,
        ease: 'power4.out',
        onUpdate: () => {
          for (let i = 0; i < proxies.length; i++) {
            barHeightsRef.current[i] = proxies[i].val;
          }
        },
        scrollTrigger: {
          trigger: sectionRef.current,
          start,
          once: true,
        },
      });
    };

    mm.add('(min-width: 768px)', () => {
      animateBars(0.055, 1.15, 'top 75%');
    });

    mm.add('(max-width: 767px)', () => {
      animateBars(0.05, 1.05, 'top 82%');
    });

    requestScrollTriggerRefresh();

    return () => {
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="market-trends"
      aria-labelledby="market-trends-heading"
      className="flex min-h-[100dvh] items-center bg-transparent py-12 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto flex flex-col items-stretch gap-6 lg:flex-row lg:items-center lg:gap-12">
          {/* 3D Bar Chart (Top 50dvh on mobile, Left 50% on desktop) */}
          <div className="relative z-0 h-[50dvh] min-h-[280px] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#05080F] shadow-2xl touch-pan-y dark:border-white/10 sm:h-[380px] lg:h-[480px] lg:w-1/2">
            {webglAvailable && isNearViewport ? (
              <WebGLErrorBoundary
                contextName="BarChart3D"
                fallback={
                  <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-teal-400">
                    3D Market Trends Visualization
                  </div>
                }
              >
                <Canvas
                  dpr={isSoftwareGl ? 1 : [1, 1.5]}
                  camera={{ position: [0, 2.35, 4.9], fov: 42, near: 0.1, far: 40 }}
                  style={{ touchAction: 'pan-y' }}
                  gl={{ antialias: !isSoftwareGl && !isMobile, powerPreference: 'high-performance' }}
                  onCreated={({ gl }) => {
                    if (!gl.getContext()) setContextLost(true);
                  }}
                >
                  <color attach="background" args={['#05080F']} />
                  <BarGridScene
                    barHeightsRef={barHeightsRef}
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
                3D Market Trends Visualization
              </div>
            )}

            {webglAvailable && contextLost && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#05080F]/95 p-6 font-mono text-xs text-teal-400">
                3D Market Trends Visualization
              </div>
            )}
          </div>

          {/* Text Content (Bottom on mobile, Right 50% on desktop) */}
          <div className="relative z-10 flex w-full flex-col justify-center rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-black/50 sm:p-9 lg:w-1/2 lg:backdrop-blur-xl dark:lg:bg-white/[0.03]">
            <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
              Market Trends
            </p>
            <h2
              id="market-trends-heading"
              data-reveal-title
              className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
            >
              Sales &amp; Growth Analysis
            </h2>
            <div data-reveal-lines className="mt-6 space-y-4">
              <p
                data-reveal-line
                className="text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
              >
                Combining corporate finance fundamentals with hands-on sales execution at Adams
                Housing, Multan to evaluate revenue drivers, lead conversion momentum, and
                commercial performance.
              </p>
              <p
                data-reveal-line
                className="text-sm leading-relaxed text-slate-600 dark:text-slate-400"
              >
                Built on structured Microsoft Excel modeling, microeconomic and macroeconomic
                context, and clear financial reporting.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
