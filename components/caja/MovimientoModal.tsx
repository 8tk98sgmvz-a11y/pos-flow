'use client';

import { useState } from 'react';
import { MovimientoMonto } from '@/components/flujo/MovimientoMonto';
import { fmtDecimales, parseMontoInput } from '@/lib/flujo/monto-fmt';
import { tipoANaturaleza, TIPOS_MOV, type TipoMovUi } from '@/lib/flujo/naturaleza';
import { registrarMovimientoCaja } from '@/lib/services/caja';
import { vibrarToque } from '@/lib/feedback';
import { sonarCobro } from '@/lib/sonido';
import { resolverCuentaCanal, type CanalCuenta, type CuentaBanco } from '@/lib/cuentas-banco';
import { initialValuesVacios, type InitialValuesMovimiento } from '@/lib/voz/schema';
import { BankAccountPicker } from './BankAccountPicker';

const ACENTO: Record<
  TipoMovUi,
  { pill: string; marco: string; monto: 'entrada' | 'salida' | 'retiro' }
> = {
  entrada: {
    pill: 'bg-[#008060] text-white',
    marco: 'border-[#008060]/40 bg-[#F4FAF7]',
    monto: 'entrada',
  },
  salida: {
    pill: 'bg-[#C4320A] text-white',
    marco: 'border-[#C4320A]/40 bg-[#FDF6F4]',
    monto: 'salida',
  },
  retiro: {
    pill: 'bg-[#8A5A00] text-white',
    marco: 'border-[#8A5A00]/40 bg-[#FBF7F0]',
    monto: 'retiro',
  },
};

export function MovimientoModal({
  initialValues,
  onCerrar,
  onListo,
}: {
  initialValues?: InitialValuesMovimiento | null;
  onCerrar: () => void;
  onListo: () => void;
}) {
  const base = initialValues || initialValuesVacios();
  const vinculoInicial = resolverCuentaCanal(base.canal || base.cuenta);
  const [monto, setMonto] = useState(base.monto != null && base.monto > 0 ? fmtDecimales(base.monto) : '0.00');
  const [tipo, setTipo] = useState<TipoMovUi | ''>(base.tipo);
  const [cuenta, setCuenta] = useState<CuentaBanco | ''>(vinculoInicial?.accountId || '');
  const [canal, setCanal] = useState<CanalCuenta | ''>(vinculoInicial?.canal || '');
  const [nota, setNota] = useState(base.nota || '');
  const [busy, setBusy] = useState(false);
  const valor = parseMontoInput(monto);
  const acento = tipo ? ACENTO[tipo] : null;

  const confirmar = async () => {
    const vinculo = resolverCuentaCanal(canal || cuenta);
    if (busy || valor <= 0 || !tipo || !vinculo) return;
    setBusy(true);
    const ok = await registrarMovimientoCaja({
      naturaleza: tipoANaturaleza(tipo),
      monto: valor,
      bolsillo: vinculo.canal,
      nota,
    });
    setBusy(false);
    if (!ok) return;
    sonarCobro();
    if (tipo === 'entrada') vibrarToque();
    onListo();
    onCerrar();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-3 sm:items-center">
      <button type="button" aria-label="Cerrar" className="absolute inset-0" onClick={onCerrar} />
      <div
        className={`glass-card relative z-10 w-full max-w-md space-y-4 border p-4 ${
          acento ? acento.marco : 'border-black/10 bg-white'
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-medium text-[#1A1A1A]">Movimiento</p>
          <button type="button" onClick={onCerrar} className="glass-button h-8 w-8 px-0 text-lg leading-none">
            ×
          </button>
        </div>

        <MovimientoMonto value={monto} onChange={setMonto} tono={acento?.monto || ''} />

        <div className="flex gap-2">
          {TIPOS_MOV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTipo(item.id)}
              className={`h-9 flex-1 rounded-full text-[13px] font-medium ${
                tipo === item.id ? ACENTO[item.id].pill : 'bg-white text-[#1A1A1A] ring-1 ring-black/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <BankAccountPicker
          value={cuenta}
          onChange={(id) => {
            setCuenta(id);
            setCanal(id);
          }}
        />

        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-[#616161]">Nota</span>
          <input
            placeholder="Opcional"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className="flujo-campo h-11 w-full px-3 text-[14px] text-[#1A1A1A] outline-none"
          />
        </label>

        <button
          type="button"
          disabled={busy || valor <= 0}
          onClick={() => void confirmar()}
          className="glass-button glass-button-primary h-12 w-full text-[15px] font-semibold disabled:opacity-40"
        >
          {busy ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </div>
  );
}
