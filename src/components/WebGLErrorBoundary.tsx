import { Component, type ErrorInfo, type ReactNode } from 'react';

interface BoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  contextName?: string;
}

interface BoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Isolates WebGL / React Three Fiber initialization or runtime shader errors
 * so a GPU/driver issue cannot crash the rest of the portfolio.
 */
export class WebGLErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'WebGL rendering error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(
      `[WebGLErrorBoundary:${this.props.contextName ?? 'Canvas'}]`,
      error,
      info.componentStack
    );
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

/**
 * Isolates optional post-processing passes (Bloom / EffectComposer).
 * If a GPU/browser rejects HalfFloat FBOs or post-processing shaders,
 * the underlying 3D scene and animation loop continue running smoothly.
 */
export class PostProcessingErrorBoundary extends Component<
  { children: ReactNode; contextName?: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.warn(
      `[PostProcessingErrorBoundary:${this.props.contextName ?? 'Scene'}] Disabling post-processing pass due to GPU error:`,
      error
    );
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
