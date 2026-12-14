'use client';

import { useEffect, useState } from 'react';
import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';
import { onLive } from '@/lib/live';
import { listarPasarelas } from '@/lib/services/pagos';

export function SettingsFinanzas() {
  const [comision, setComision] = useState('Cargando…');

  useEffect(() => {
    let vivo = true;
    const cargar = () => {
      void listarPasarelas()
        .then((filas) => {
          if (!vivo) return;
          const activa = filas.find((p) => p.activo);
          setComision(activa ? `${activa.nombre} · ${activa.comisionPct}%` : 'Ninguna activa');
        })
        .catch(() => {
          if (vivo) setComision('No se pudo leer');
        });
    };
    cargar();
    const stop = onLive(cargar);
    return () => {
      vivo = false;
      stop();
    };
  }, []);

  return (
    <AjustePanel
      titulo="Finanzas y margen real"
      ayuda="Fiados no son efectivo. La comisión de tarjeta sale de Pasarelas."
    >
      <AjusteFila titulo="Flujo real" ayuda="Efectivo y billeteras en caja. La tarjeta espera la liquidación.">
        <span className="text-[13px] text-muted">Flujo de caja</span>
      </AjusteFila>
      <AjusteFila titulo="Margen neto" ayuda="ingreso − costo real − comisión de la pasarela.">
        <span className="text-[13px] text-muted">Neto a liquidar</span>
      </AjusteFila>
      <AjusteFila titulo="Pasarela activa" ayuda="La comisión se define en Ajustes → Pasarelas.">
        <span className="text-[14px] tabular-nums text-foreground">{comision}</span>
      </AjusteFila>
      <AjusteFila titulo="Costo pendiente" ayuda="Si falta costo, el ítem se marca; no se inventa %.">
        <span className="text-[13px] text-muted">Obligatorio</span>
      </AjusteFila>
    </AjustePanel>
  );
}
