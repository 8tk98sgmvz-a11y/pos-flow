'use client';

import { useState } from 'react';
import { ArqueoShell } from '@/components/dashboard/arqueo-shell';
import { ClaveSupervisor } from '@/components/supervisor/clave-supervisor';
import { Button, Card, Input, Text } from '@/components/ui';
import { soles } from '@/lib/arqueo/formato';
import { useArqueo } from '@/lib/arqueo/use-arqueo';
import { leerClaveSupervisor, supervisorActiva } from '@/lib/supervisor';

export default function ArqueoPage() {
  const caja = useArqueo();
  const [pideClave, setPideClave] = useState(false);

  async function cerrar() {
    if ((await supervisorActiva()) && !leerClaveSupervisor()) {
      setPideClave(true);
      return;
    }
    await caja.guardar();
  }

  const texto =
    caja.resultado?.resultado === 'sobrante'
      ? 'Sobrante'
      : caja.resultado?.resultado === 'faltante'
        ? 'Faltante'
        : 'Cuadre exacto';

  return (
    <ArqueoShell>
      <Card className="max-w-md p-4">
        <Text variant="caption">Cierre ciego · solo el efectivo contado</Text>
        <Input
          value={caja.contado}
          onChange={(e) => caja.setContado(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void cerrar()}
          type="number"
          placeholder="0.00"
          className="mt-3 h-14 text-[28px] font-semibold tabular-nums"
          autoFocus
        />
        <Button variant="primary" className="mt-3 h-12 w-full text-[15px] font-semibold" onClick={() => void cerrar()}>
          Confirmar conteo
        </Button>
        {caja.error ? <p className="mt-2 text-[13px] text-[#8A6A00]">{caja.error}</p> : null}
      </Card>
      {caja.resultado ? (
        <Card className="mt-3 max-w-md p-4">
          <p className="text-[13px] text-[#616161]">Resultado</p>
          <p className="mt-1 text-[28px] font-semibold tracking-[-0.03em]">{texto}</p>
          <p className="mt-2 text-[14px] tabular-nums text-[#1A1A1A]">Contado {soles(caja.resultado.declarado)}</p>
          <p className="text-[14px] tabular-nums text-[#616161]">Sistema {soles(caja.resultado.sistema)}</p>
          <p className="mt-1 text-[16px] font-semibold tabular-nums">
            {caja.resultado.diferencia > 0 ? '+' : ''}
            {soles(caja.resultado.diferencia)}
          </p>
        </Card>
      ) : null}
      {caja.historial.length ? (
        <div className="mt-4 max-w-md">
          <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.06em] text-[#616161]">Cierres anteriores</p>
          {caja.historial.slice(0, 6).map((row) => (
            <div key={row.id} className="flex items-center justify-between border-t border-[#E3E3E3] py-2 text-[13px]">
              <span className="tabular-nums">Contado {soles(row.declarado)}</span>
              <span className="tabular-nums text-[#616161]">
                {row.diferencia === 0 ? 'Exacto' : row.diferencia > 0 ? `Sobrante ${soles(row.diferencia)}` : `Faltante ${soles(Math.abs(row.diferencia))}`}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {pideClave ? (
        <ClaveSupervisor
          onCerrar={() => setPideClave(false)}
          onLista={() => {
            setPideClave(false);
            void caja.guardar();
          }}
        />
      ) : null}
    </ArqueoShell>
  );
}
