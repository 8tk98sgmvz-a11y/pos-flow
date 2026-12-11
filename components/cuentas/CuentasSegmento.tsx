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
      label="Tipo de cuenta"
      className="w-full justify-center"
      value={tab}
      onChange={onTab}
      options={[
        { id: 'cobrar', label: 'Por cobrar' },
        { id: 'pagar', label: 'Por pagar' },
      ]}
    />
  );
}
