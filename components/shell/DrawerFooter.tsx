'use client';

import Link from 'next/link';

export function DrawerFooter({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-white/10 p-2.5">
      <Link
        href="/ajustes?seccion=cuenta"
        prefetch
        onClick={onDone}
        aria-label="Personal y cuenta"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/85 hover:bg-[#262626]"
        title="Personal"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 1116 0" />
        </svg>
      </Link>
      <Link
        href="/pos"
        prefetch
        onClick={onDone}
        className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-xl bg-white text-[13px] font-semibold tracking-[-0.01em] text-[#1a1a1a]"
      >
        Cobrar
      </Link>
      <Link
        href="/ajustes"
        prefetch
        onClick={onDone}
        aria-label="Ajustes"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/85 hover:bg-[#262626]"
        title="Ajustes"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </Link>
    </div>
  );
}
