import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';

interface SceneLifecycleProps {
  onContextLost?: (lost: boolean) => void;
  glRef?: React.MutableRefObject<THREE.WebGLRenderer | null>;
}

/**
 * Manages WebGL context loss/restoration, browser tab visibility resume,
 * resize/orientation camera aspect updates, and clean listener disposal
 * across desktop, tablet, and mobile browsers.
 */
export function SceneLifecycle({ onContextLost, glRef }: SceneLifecycleProps) {
  const { gl, camera, size, clock, invalidate, scene } = useThree();

  // Track active renderer reference for parent unmount disposal
  useEffect(() => {
    if (glRef) {
      glRef.current = gl;
    }
    return () => {
      if (glRef && glRef.current === gl) {
        glRef.current = null;
      }
    };
  }, [gl, glRef]);

  // Ensure camera aspect matches container across portrait/landscape rotations and resizes
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera && size.width > 0 && size.height > 0) {
      const nextAspect = size.width / size.height;
      if (Math.abs(camera.aspect - nextAspect) > 0.001) {
        camera.aspect = nextAspect;
        camera.updateProjectionMatrix();
      }
      invalidate();
    }
  }, [camera, size.width, size.height, invalidate]);

  // WebGL context lost / restored with guaranteed listener cleanup
  useEffect(() => {
    const canvas = gl.domElement;
    if (!canvas) return;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onContextLost?.(true);
    };

    const handleContextRestored = () => {
      onContextLost?.(false);
      clock.getDelta();
      gl.compile(scene, camera);
      invalidate();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
    };
  }, [gl, scene, camera, clock, invalidate, onContextLost]);

  // Resume animation loop smoothly when returning from background tab or phone sleep
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const resumeRender = () => {
      if (document.hidden) return;
      try {
        const rawGl = gl.getContext();
        if (rawGl && rawGl.isContextLost()) {
          onContextLost?.(true);
          return;
        }
        onContextLost?.(false);
        clock.getDelta();
        if (camera instanceof THREE.PerspectiveCamera && size.width > 0 && size.height > 0) {
          camera.aspect = size.width / size.height;
          camera.updateProjectionMatrix();
        }
        invalidate();
      } catch {
        // Ignore transient visibility checks
      }
    };

    document.addEventListener('visibilitychange', resumeRender);
    window.addEventListener('pageshow', resumeRender);
    window.addEventListener('focus', resumeRender);

    return () => {
      document.removeEventListener('visibilitychange', resumeRender);
      window.removeEventListener('pageshow', resumeRender);
      window.removeEventListener('focus', resumeRender);
    };
  }, [gl, camera, size.width, size.height, clock, invalidate, onContextLost]);

  return null;
}
