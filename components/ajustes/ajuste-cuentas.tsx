'use client';

import { Button, Input } from '@/components/ui';
import { BOLSILLOS_MOV } from '@/lib/flujo/bolsillos';
import { useAjustes } from '@/lib/ajustes/use-ajustes';
import { AjusteFila } from './ajuste-fila';
import { AjustePanel } from './ajuste-panel';

const campo = 'h-9 w-full sm:w-44';

/** Cuentas de cobro/pago visibles en Movimiento y POS (Neon vía /api/negocio). */
export function AjusteCuentas() {
  const a = useAjustes();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void a.guardar();
      }}
      className="space-y-3"
    >
      <AjustePanel
        titulo="Cuentas de cobro y pago"
        ayuda="Medios que usa Caja y Movimiento. El número de Yape sale en el cobro."
        pie={
          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3">
            <p className={`text-caption ${a.aviso === 'Guardado' ? 'text-success' : 'text-danger'}`}>{a.aviso}</p>
            <Button variant="primary" type="submit" className="h-9 px-4 text-sm" disabled={a.guardando}>
              {a.guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        }
      >
        <div className="divide-y divide-white/10 px-1">
          {BOLSILLOS_MOV.map((b) => (
            <div key={b.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-[15px] font-medium text-foreground">{b.label}</span>
              <span className="ml-auto text-[12px] text-muted">Activa en Caja</span>
            </div>
          ))}
        </div>
        <AjusteFila titulo="Número Yape" ayuda="Lo ve el cliente al pagar con Yape.">
          <Input value={a.yape} onChange={(e) => a.setYape(e.target.value)} className={campo} placeholder="Opcional" />
        </AjusteFila>
      </AjustePanel>
    </form>
  );
}
