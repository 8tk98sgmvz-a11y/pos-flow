'use client';

import { useEffect, useRef, useState } from 'react';
import type { CanalGasto } from '@/lib/caja';
import { bolsilloOk } from '@/lib/flujo/bolsillos';
import { fmtDecimales, parseMontoInput } from '@/lib/flujo/monto-fmt';
import { registrarMovimientoCaja } from '@/lib/services/caja';
import { TIPOS_MOV, tipoANaturaleza, type TipoMovUi } from '@/lib/flujo/naturaleza';
import { leerUltimoBolsillo } from '@/lib/flujo/preferencias';
import type { MovimientoVoz } from '@/lib/flujo/interpretar-voz';
import { vibrarToque } from '@/lib/feedback';
import { sonarCobro } from '@/lib/sonido';
import { MovimientoBolsilloCampo } from './MovimientoBolsilloCampo';
import { MovimientoBolsilloSheet } from './MovimientoBolsilloSheet';
import { MovimientoMonto } from './MovimientoMonto';
import { MovimientoSelect } from './MovimientoSelect';

export function MovimientoForm({
  onListo,
  voz,
}: {
  onListo: () => void;
  voz?: MovimientoVoz | null;
}) {
  const anclaCuenta = useRef<HTMLDivElement>(null);
  const [abrirCuenta, setAbrirCuenta] = useState(false);
  const [tipo, setTipo] = useState<TipoMovUi | ''>(voz ? voz.tipo : 'salida');
  const [cuenta, setCuenta] = useState<CanalGasto | ''>(voz ? voz.cuenta : 'EFECTIVO');
  const [monto, setMonto] = useState(voz?.monto != null && voz.monto > 0 ? fmtDecimales(voz.monto) : '0.00');
  const [nota, setNota] = useState(voz?.nota || '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (voz) return;
    setCuenta(bolsilloOk(leerUltimoBolsillo()));
  }, [voz]);

  const guardar = async () => {
    if (busy || !tipo || !cuenta) return;
    const valor = parseMontoInput(monto);
    if (valor <= 0) return;
    setBusy(true);
    let ok = false;
    try {
      ok = await registrarMovimientoCaja({
        naturaleza: tipoANaturaleza(tipo),
        monto: valor,
        bolsillo: bolsilloOk(cuenta),
        nota,
      });
    } catch {
      ok = false;
    }
    setBusy(false);
    if (!ok) return;
    sonarCobro();
    if (tipo === 'entrada') vibrarToque();
    onListo();
  };

  return (
    <div className="relative space-y-4">
      <MovimientoMonto value={monto} onChange={setMonto} />
      <MovimientoSelect label="Movimiento" value={tipo} options={[...TIPOS_MOV]} onChange={setTipo} />
      <div ref={anclaCuenta} className="relative z-10">
        <MovimientoBolsilloCampo
          value={cuenta}
          onAbrir={() => setAbrirCuenta((v) => !v)}
        />
        {abrirCuenta ? (
          <MovimientoBolsilloSheet
            value={cuenta}
            anclaRef={anclaCuenta}
            onCerrar={() => setAbrirCuenta(false)}
            onElegir={(id) => {
              setCuenta(id);
              setAbrirCuenta(false);
            }}
          />
        ) : null}
      </div>
      <label className="block">
        <span className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-muted">Nota</span>
        <input
          placeholder="Opcional"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void guardar();
          }}
          className="flujo-campo h-11 w-full px-3 text-[14px] text-foreground placeholder:text-muted outline-none"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setMonto(fmtDecimales(parseMontoInput(monto)));
          void guardar();
        }}
        className="glass-button glass-button-primary h-12 w-full text-[15px] font-semibold tracking-[-0.01em]"
      >
        {busy ? 'Guardando…' : 'Confirmar'}
      </button>
    </div>
  );
}
