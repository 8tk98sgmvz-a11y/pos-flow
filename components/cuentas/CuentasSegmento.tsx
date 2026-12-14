'use client';

import { GlassPillGroup } from '@/components/ui';

export type CuentasTab = 'cobrar' | 'pagar';

export function CuentasSegmento({
  tab,
  onTab,
}: {
  tab: CuentasTab;
  onTab: (t: CuentasTab) => void;
}) {
  return (
    <GlassPillGroup
      label="Cartera"
      className="w-full justify-center"
      value={tab}
      onChange={onTab}
      options={[
        { id: 'cobrar', label: 'Fiados por cobrar' },
        { id: 'pagar', label: 'Deudas a proveedores' },
      ]}
    />
  );
}
