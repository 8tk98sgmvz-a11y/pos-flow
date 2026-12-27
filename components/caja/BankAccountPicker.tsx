'use client';

import type { CuentaBanco } from '@/lib/cuentas-banco';
import { BankLogo } from './BankLogo';

export const CUENTAS_PICKER: {
  id: CuentaBanco;
  titulo: string;
  sublabel: string;
  borde: string;
  fondo: string;
}[] = [
  { id: 'BCP', titulo: 'BCP', sublabel: 'Cuenta', borde: '#004192', fondo: '#F3F6FB' },
  { id: 'BBVA', titulo: 'BBVA', sublabel: 'Cuenta', borde: '#001391', fondo: '#F3F4FB' },
  { id: 'INTERBANK', titulo: 'Interbank', sublabel: 'Transferencia', borde: '#00A24F', fondo: '#F2FAF5' },
  { id: 'EFECTIVO', titulo: 'Efectivo', sublabel: 'Caja', borde: '#008060', fondo: '#F3FAF7' },
];

export function BankAccountPicker({
  value,
  onChange,
}: {
  value: CuentaBanco | '';
  onChange: (id: CuentaBanco) => void;
}) {
  return (
    <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {CUENTAS_PICKER.map((cuenta) => {
        const activa = value === cuenta.id;
        return (
          <button
            key={cuenta.id}
            type="button"
            onClick={() => onChange(cuenta.id)}
            className="flex h-[76px] w-[124px] shrink-0 snap-start flex-col items-start justify-center gap-1 rounded-2xl border px-2 text-left"
            style={
              activa
                ? { borderColor: cuenta.borde, backgroundColor: cuenta.fondo, boxShadow: `inset 0 0 0 1px ${cuenta.borde}` }
                : { borderColor: 'rgb(var(--ds-color-border))', backgroundColor: 'rgb(var(--ds-color-surface))' }
            }
          >
            <BankLogo banco={cuenta.id} />
            <span className="w-full min-w-0 truncate text-[12px] font-semibold text-[#1A1A1A]">{cuenta.titulo}</span>
            <span className="w-full min-w-0 truncate text-[10px] text-[#616161]">{cuenta.sublabel}</span>
          </button>
        );
      })}
    </div>
  );
}
