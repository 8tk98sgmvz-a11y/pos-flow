'use client';

import Image from 'next/image';
import type { CanalGasto } from '@/lib/caja';
import { bolsilloDe } from '@/lib/flujo/bolsillos';

const SIZE = { sm: 32, md: 40 } as const;

export function BolsilloIcon({
  id,
  size = 'md',
}: {
  id: CanalGasto;
  size?: keyof typeof SIZE;
}) {
  const b = bolsilloDe(id);
  const px = SIZE[size];
  const banco = id === 'BCP' || id === 'BBVA' || id === 'INTERBANK';

  if (banco && b.img) {
    const alto = size === 'sm' ? 28 : 34;
    const ancho = size === 'sm' ? 64 : 78;
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white px-1 ring-1 ring-black/10"
        style={{ width: ancho, height: alto }}
        aria-hidden
      >
        <img src={b.img} alt="" className="h-full w-full object-contain" />
      </span>
    );
  }

  if (!b.img) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-[10px] text-[10px] font-semibold tracking-[-0.02em] text-white"
        style={{ width: px, height: px, backgroundColor: b.color }}
        aria-hidden
      >
        {b.iniciales}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-black ${b.anillo}`}
      style={{ width: px, height: px }}
      aria-hidden
    >
      <Image
        src={b.img}
        alt=""
        width={px}
        height={px}
        className="h-full w-full object-cover"
        priority={false}
      />
    </span>
  );
}
