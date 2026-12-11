'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { closeDrawer, onDrawerClose, onDrawerOpen } from '@/lib/shell/drawer-bus';

export function useDrawer() {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  openRef.current = open;

  const close = useCallback(() => {
    const wasOpen = openRef.current;
    setOpen(false);
    if (wasOpen) closeDrawer();
  }, []);

  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [open, close]);

  useEffect(() => {
    const stopOpen = onDrawerOpen(() => setOpen(true));
    const stopClose = onDrawerClose(() => setOpen(false));
    return () => {
      stopOpen();
      stopClose();
    };
  }, []);

  return { open, close, toggle };
}
