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

interface RiskNode {
  pos: [number, number, number];
  highRisk: boolean;
  radius: number;
  connections: number[];
}

const RISK_NODES: readonly RiskNode[] = [
  { pos: [-1.4, -0.8, 0.5], highRisk: false, radius: 0.1, connections: [1, 3] },
  { pos: [-0.8, -0.3, -0.4], highRisk: false, radius: 0.09, connections: [2, 4] },
  { pos: [-0.2, 0.2, 0.7], highRisk: false, radius: 0.11, connections: [4, 5] },
  { pos: [-1.1, 0.4, -0.9], highRisk: false, radius: 0.085, connections: [4, 6] },
  { pos: [0.1, -0.5, -0.2], highRisk: false, radius: 0.1, connections: [5, 7] },
  { pos: [0.5, 0.7, 0.4], highRisk: true, radius: 0.125, connections: [6, 8, 9] },
  { pos: [-0.4, 1.0, -0.5], highRisk: true, radius: 0.115, connections: [8] },
  { pos: [1.1, -0.2, 0.8], highRisk: false, radius: 0.095, connections: [9, 10] },
  { pos: [0.85, 1.15, -0.7], highRisk: true, radius: 0.13, connections: [9, 11] },
  { pos: [1.4, 0.55, 0.2], highRisk: true, radius: 0.12, connections: [10, 11] },
  { pos: [1.55, -0.75, -0.5], highRisk: false, radius: 0.09, connections: [11] },
  { pos: [1.25, 0.95, 0.95], highRisk: true, radius: 0.135, connections: [] },
];

function RiskMatrixScene({
  panProgressRef,
  isMobile,
  isSoftwareGl,
  reducedMotion,
  onContextLost,
  glRef,
}: {
  panProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  onContextLost: (lost: boolean) => void;
  glRef: React.MutableRefObject<THREE.WebGLRenderer | null>;
}) {
  const sphereRefs = useRef<Array<THREE.Mesh | null>>([]);
  const { camera, size } = useThree();

  const { gridGeo, edgeGeo } = useMemo(() => {
    const gridLines: number[] = [];
    const extent = 1.9;
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const p = -extent + (i * (extent * 2)) / steps;
      gridLines.push(-extent, -1.3, p, extent, -1.3, p);
      gridLines.push(p, -1.3, -extent, p, -1.3, extent);
      gridLines.push(-extent, -1.3 + (i * 2.8) / steps, -1.5, extent, -1.3 + (i * 2.8) / steps, -1.5);
      gridLines.push(p, -1.3, -1.5, p, 1.5, -1.5);
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridLines, 3));

    const edgePositions: number[] = [];
    RISK_NODES.forEach((node) => {
      node.connections.forEach((target) => {
        const other = RISK_NODES[target];
        if (!other) return;
        edgePositions.push(
          node.pos[0],
          node.pos[1],
          node.pos[2],
          other.pos[0],
          other.pos[1],
          other.pos[2]
        );
      });
    });
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));

    return { gridGeo: gGeo, edgeGeo: eGeo };
  }, []);

  useEffect(() => {
    return () => {
      gridGeo.dispose();
      edgeGeo.dispose();
    };
  }, [gridGeo, edgeGeo]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const pan = panProgressRef.current;
    const aspect = size.height > 0 ? size.width / size.height : 1.2;

    const targetCamX = -1.1 + pan * 2.2;
    const targetCamY = 0.65 - pan * 0.35;
    const targetCamZ = aspect < 0.95 ? 5.6 : aspect < 1.15 ? 5.1 : 4.7;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.8, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.8, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.8, dt);
    camera.lookAt(0, 0.05, 0);

    if (reducedMotion) return;

    RISK_NODES.forEach((node, idx) => {
      const mesh = sphereRefs.current[idx];
      if (!mesh) return;
      mesh.position.y = node.pos[1] + Math.sin(t * 1.4 + idx * 0.9) * 0.07;
      const pulse = 1 + Math.sin(t * 2.1 + idx * 1.2) * 0.12;
      mesh.scale.setScalar(pulse);
    });
  });

  return (
    <>
      <SceneLifecycle onContextLost={onContextLost} glRef={glRef} />

      <ambientLight intensity={0.35} color="#94A3B8" />
      <pointLight position={[1.5, 1.5, 2]} intensity={1.8} color="#F97316" />
      <pointLight position={[-1.5, -0.5, 2]} intensity={1.8} color="#2DD4BF" />

      <lineSegments geometry={gridGeo}>
        <lineBasicMaterial color="#334155" transparent opacity={0.55} />
      </lineSegments>

      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial color="#2DD4BF" transparent opacity={0.28} />
      </lineSegments>

      {RISK_NODES.map((node, idx) => {
        const color = node.highRisk ? '#FB923C' : '#2DD4BF';
        const emissive = node.highRisk ? '#EF4444' : '#00FFA3';
        return (
          <mesh
            key={`${node.pos[0]}-${node.pos[1]}-${idx}`}
            ref={(el) => {
              sphereRefs.current[idx] = el;
            }}
            position={node.pos}
          >
            <sphereGeometry args={[node.radius, isMobile ? 14 : 20, isMobile ? 14 : 20]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={node.highRisk ? 2.0 : 1.5}
              roughness={0.2}
              metalness={0.3}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {!isSoftwareGl && (
        <PostProcessingErrorBoundary contextName="RiskMatrix3D">
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              levels={isMobile ? 4 : 6}
              luminanceThreshold={0.9}
              luminanceSmoothing={0.25}
              intensity={1.05}
            />
          </EffectComposer>
        </PostProcessingErrorBoundary>
      )}
    </>
  );
}

export function RiskMatrix3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const panProgressRef = useRef(0.5);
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
    if (typeof window === 'undefined' || !sectionRef.current || prefersReducedMotion()) {
      panProgressRef.current = 0.5;
      return;
    }

    const mm = gsap.matchMedia(sectionRef);

    // Apply the exact same ScrollTrigger camera pan on both desktop and mobile
    mm.add('(min-width: 0px)', () => {
      panProgressRef.current = 0;
      gsap.to(panProgressRef, {
        current: 1,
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

    requestScrollTriggerRefresh();

    return () => {
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="risk-matrix"
      aria-labelledby="risk-matrix-heading"
      className="flex min-h-[100dvh] items-center bg-transparent py-12 sm:py-20"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto flex flex-col items-stretch gap-6 lg:flex-row-reverse lg:items-center lg:gap-12">
          {/* 3D Scatter Plot / Coordinate Matrix (Top 50dvh on mobile, Right 50% on desktop) */}
          <div className="relative z-0 h-[50dvh] min-h-[280px] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#05080F] shadow-2xl touch-pan-y dark:border-white/10 sm:h-[380px] lg:h-[480px] lg:w-1/2">
            {webglAvailable && isNearViewport ? (
              <WebGLErrorBoundary
                contextName="RiskMatrix3D"
                fallback={
                  <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-teal-400">
                    3D Risk Matrix Visualization
                  </div>
                }
              >
                <Canvas
                  dpr={isSoftwareGl ? 1 : [1, 1.5]}
                  camera={{ position: [-1.1, 0.65, 4.7], fov: 42, near: 0.1, far: 40 }}
                  style={{ touchAction: 'pan-y' }}
                  gl={{ antialias: !isSoftwareGl && !isMobile, powerPreference: 'high-performance' }}
                  onCreated={({ gl }) => {
                    if (!gl.getContext()) setContextLost(true);
                  }}
                >
                  <color attach="background" args={['#05080F']} />
                  <RiskMatrixScene
                    panProgressRef={panProgressRef}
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
                3D Risk Matrix Visualization
              </div>
            )}

            {webglAvailable && contextLost && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#05080F]/95 p-6 font-mono text-xs text-teal-400">
                3D Risk Matrix Visualization
              </div>
            )}
          </div>

          {/* Text Content (Bottom on mobile, Left 50% on desktop) */}
          <div className="relative z-10 flex w-full flex-col justify-center rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-2xl backdrop-blur-sm dark:border-white/10 dark:bg-black/50 sm:p-9 lg:w-1/2 lg:backdrop-blur-xl dark:lg:bg-white/[0.03]">
            <p className="font-mono text-xs tracking-wider text-orange-600 uppercase dark:text-orange-400">
              Risk Matrix
            </p>
            <h2
              id="risk-matrix-heading"
              data-reveal-title
              className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
            >
              Risk Assessment &amp; Fraud Management
            </h2>
            <div data-reveal-lines className="mt-6 space-y-4">
              <p
                data-reveal-line
                className="text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
              >
                Focused on banking audit, online fraud and risk management, investment and risk
                analysis, and operational controls that surface elevated exposures early.
              </p>
              <p
                data-reveal-line
                className="text-sm leading-relaxed text-slate-600 dark:text-slate-400"
              >
                Analytical and detail-oriented problem solving across financial accounting and
                banking operations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
