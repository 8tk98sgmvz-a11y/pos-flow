'use client';

import { useState } from 'react';
import { Input } from '@/components/ui';
import { altaCuenta } from '@/lib/cuentas/alta';
import type { LadoCuenta } from '@/lib/cuentas/tag';
import { CuentasSheet } from './CuentasSheet';

export function CuentasNueva({
  lado,
  onCerrar,
  onListo,
}: {
  lado: LadoCuenta;
  onCerrar: () => void;
  onListo: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [monto, setMonto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cobrar = lado === 'cxc';

  const guardar = async () => {
    if (guardando) return;
    setGuardando(true);
    const ok = await altaCuenta(lado, { nombre, monto: Number(monto) });
    setGuardando(false);
    if (!ok) return;
    onListo();
    onCerrar();
  };

  return (
    <CuentasSheet
      titulo="Nueva cuenta"
      sub={cobrar ? 'Fiados por cobrar' : 'Deudas a proveedores'}
      onCerrar={onCerrar}
    >
      <div className="space-y-3">
        <Input
          autoFocus
          placeholder={cobrar ? 'Cliente' : 'Proveedor'}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <Input
          inputMode="decimal"
          placeholder="Monto S/"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void guardar();
          }}
        />
        <button
          type="button"
          disabled={guardando}
          onClick={() => void guardar()}
          className="glass-button glass-button-primary h-11 w-full text-sm"
        >
          {guardando ? 'Guardando…' : 'Crear'}
        </button>
      </div>
    </CuentasSheet>
  );
}
