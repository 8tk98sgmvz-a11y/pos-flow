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
  /** Efectivo = foto real de moneda; Yape/Plin/Banco = logos oficiales. */
  const cover = id === 'EFECTIVO';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] ${
        id === 'BANCO' ? 'bg-white p-0.5' : 'bg-black'
      } ${b.anillo}`}
      style={{ width: px, height: px }}
      aria-hidden
    >
      <Image
        src={b.img}
        alt=""
        width={px}
        height={px}
        className={cover ? 'h-full w-full object-cover' : 'h-full w-full object-contain'}
        priority={false}
      />
    </span>
  );
}
