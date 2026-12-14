'use client';

import { Suspense, useEffect, useState } from 'react';
import { DrawerFooter } from './DrawerFooter';
import { DrawerLinks } from './DrawerLinks';
import { DrawerSearch } from './DrawerSearch';

export function AppDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="Cerrar menú"
        className="absolute inset-0 bg-[#1A1A1A]/35 transition-opacity"
        onClick={onClose}
      />
      <aside className="shop-drawer absolute inset-y-0 left-0 flex w-[18.5rem] max-w-[86vw] flex-col rounded-r-2xl pb-2 shadow-[8px_0_32px_rgba(0,0,0,0.28)]">
        <DrawerSearch value={q} onChange={setQ} />
        <Suspense fallback={null}>
          <DrawerLinks q={q} onNavigate={onClose} />
        </Suspense>
        <DrawerFooter onDone={onClose} />
      </aside>
    </div>
  );
}
