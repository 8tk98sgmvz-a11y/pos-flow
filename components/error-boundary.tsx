'use client';

import { Component, type ReactNode } from 'react';

/** Si un árbol de UI truena, el resto de la app sigue. */
export class ErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode; resetKey?: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev: Readonly<{ resetKey?: string }>) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  componentDidCatch(error: Error) {
    try {
      (window as unknown as { __uiError?: string }).__uiError = String(error?.message || error);
      console.error(error);
    } catch {
      /* ignore */
    }
  }

  render() {
    if (this.state.failed) {
      return (
        this.props.fallback ?? (
          <div className="flex min-h-[40vh] items-center justify-center bg-[#F6F6F7] p-6">
            <p className="text-[13px] text-[#616161]">Esta vista no está disponible.</p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
