import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type * as THREE from 'three';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

let cachedSoftwareWebGL: boolean | null = null;
let cachedWebGLSupport: boolean | null = null;
let refreshTimerId: number | undefined;

/**
 * Checks once per session whether WebGL is available in this browser/device.
 */
export function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    cachedWebGLSupport = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } else {
      console.warn('[WebGL] WebGL context unavailable on this device/browser.');
    }
    canvas.width = 0;
    canvas.height = 0;
    return cachedWebGLSupport;
  } catch (err) {
    console.warn('[WebGL] WebGL capability probe failed:', err);
    cachedWebGLSupport = false;
    return false;
  }
}

/**
 * Detects software WebGL renderers (e.g., SwiftShader, llvmpipe) once per session
 * to avoid creating multiple throwaway WebGL probe contexts across components.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  if (cachedSoftwareWebGL !== null) return cachedSoftwareWebGL;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedWebGLSupport = false;
      cachedSoftwareWebGL = true;
      canvas.width = 0;
      canvas.height = 0;
      return true;
    }
    cachedWebGLSupport = true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.width = 0;
    canvas.height = 0;
    cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = false;
    return false;
  }
}

/**
 * Debounced ScrollTrigger refresh helper used when React.lazy 3D sections
 * or web fonts resolve asynchronously in production.
 */
export function requestScrollTriggerRefresh(): void {
  if (typeof window === 'undefined') return;
  window.clearTimeout(refreshTimerId);
  refreshTimerId = window.setTimeout(() => {
    ScrollTrigger.refresh();
  }, 120);
}

/**
 * Keeps at most ~2 section WebGL canvases mounted simultaneously (plus the persistent HeroCanvas)
 * so mobile browsers (iOS Safari / Android Chrome) never hit their 4-8 WebGL context limit.
 * Properly disposes detached WebGLRenderer instances after unmount.
 */
export function useViewportCanvas(sectionRef: RefObject<HTMLElement | null>, rootMargin = '420px 0px') {
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const glRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !sectionRef.current) return;
    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsNearViewport(entry.isIntersecting);
      },
      { rootMargin }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [sectionRef, rootMargin]);

  // When a section canvas unmounts out of viewport range, release its GPU context cleanly
  useEffect(() => {
    if (isNearViewport || !glRef.current) return;

    const detachedGl = glRef.current;
    glRef.current = null;
    setContextLost(false);

    const timer = window.setTimeout(() => {
      try {
        detachedGl.dispose();
        const rawGl = detachedGl.getContext();
        if (rawGl && !rawGl.isContextLost()) {
          rawGl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      } catch {
        // Ignore disposal errors on already-released contexts
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [isNearViewport]);

  // Also release context if the entire component unmounts
  useEffect(() => {
    return () => {
      const detachedGl = glRef.current;
      glRef.current = null;
      if (detachedGl) {
        window.setTimeout(() => {
          try {
            detachedGl.dispose();
            const rawGl = detachedGl.getContext();
            if (rawGl && !rawGl.isContextLost()) {
              rawGl.getExtension('WEBGL_lose_context')?.loseContext();
            }
          } catch {
            // Ignore cleanup errors
          }
        }, 0);
      }
    };
  }, []);

  return {
    isNearViewport,
    contextLost,
    setContextLost,
    glRef,
  };
}
