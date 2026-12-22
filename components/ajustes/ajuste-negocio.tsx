'use client';

import { Button, Input } from '@/components/ui';
import { useAjustes } from '@/lib/ajustes/use-ajustes';
import { AjusteFila } from './ajuste-fila';
import { AjustePanel } from './ajuste-panel';

const campo = 'h-9 w-full sm:w-44';

export function AjusteNegocio() {
  const a = useAjustes();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void a.guardar();
      }}
    >
      <AjustePanel
        titulo="Negocio"
        ayuda="Estos datos salen en la barra y en cada ticket."
        pie={
          <div className="flex flex-col gap-2 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className={`text-caption ${a.aviso === 'Guardado' ? 'text-success' : 'text-danger'}`}>{a.aviso}</p>
            <Button variant="primary" type="submit" className="feedback-hit h-11 w-full px-4 text-sm sm:h-9 sm:w-auto" disabled={a.guardando}>
              {a.guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        }
      >
        <AjusteFila titulo="Nombre" ayuda="Cómo se llama el negocio.">
          <Input value={a.nombre} onChange={(e) => a.setNombre(e.target.value)} className={campo} autoFocus />
        </AjusteFila>
        <AjusteFila titulo="RUC" ayuda="Opcional. Sale en el ticket.">
          <Input value={a.ruc} onChange={(e) => a.setRuc(e.target.value)} className={campo} placeholder="Opcional" />
        </AjusteFila>
        <AjusteFila titulo="WhatsApp" ayuda="Número para avisos al cliente.">
          <Input value={a.whatsapp} onChange={(e) => a.setWhatsapp(e.target.value)} className={campo} placeholder="Opcional" />
        </AjusteFila>
      </AjustePanel>
    </form>
  );
}
