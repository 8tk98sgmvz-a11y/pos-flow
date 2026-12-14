'use client';

import { startTransition } from 'react';

/** Volver instantáneo: no espera red ni refetch de sesión. */
export function irAtras(fallback = '/') {
  if (typeof window === 'undefined') return;
  startTransition(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign(fallback);
    }
  });
}
