'use client';

import { useEffect, useState } from 'react';
import { abonarCuenta } from '@/lib/cuentas/abonar';
import { abonosDe, saldoDe, type Abono } from '@/lib/cuentas/saldo';
import type { Bolsillo, LadoCuenta } from '@/lib/cuentas/tag';
import { sonarCobro } from '@/lib/sonido';
import { CuentasAbono } from './CuentasAbono';
import { CuentasHistorial } from './CuentasHistorial';
import { CuentasSheet } from './CuentasSheet';

export function CuentasDetalle(p: {
  lado: LadoCuenta;
  id: string;
  nombre: string;
  montoOriginal: number;
  onCerrar: () => void;
  onListo: () => void;
}) {
  const [abonos, setAbonos] = useState<Abono[]>([]);
  const [bolsillo, setBolsillo] = useState<Bolsillo>('EFECTIVO');
  const saldo = saldoDe(p.montoOriginal, abonos);

  useEffect(() => {
    void abonosDe(p.lado, p.id).then(setAbonos);
  }, [p.lado, p.id]);

  const go = async (liquidar: boolean, monto = 0) => {
    const ok = await abonarCuenta({
      lado: p.lado,
      id: p.id,
      nombre: p.nombre,
      montoOriginal: p.montoOriginal,
      monto,
      bolsillo,
      liquidar,
    });
    if (!ok) return;
    sonarCobro();
    p.onListo();
    p.onCerrar();
  };

  return (
    <CuentasSheet
      titulo={p.nombre}
      sub={`Original S/ ${p.montoOriginal.toFixed(2)} · Resta S/ ${saldo.toFixed(2)}`}
      onCerrar={p.onCerrar}
    >
      <CuentasHistorial abonos={abonos} />
      <CuentasAbono
        bolsillo={bolsillo}
        saldo={saldo}
        onBolsillo={setBolsillo}
        onAbonar={(m) => void go(false, m)}
        onLiquidar={() => void go(true)}
      />
    </CuentasSheet>
  );
}
