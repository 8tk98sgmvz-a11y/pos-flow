'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CuentaPorCobrar } from '@/lib/cxc';
import { ordenarCuentas } from '@/lib/cuentas/ordenar';
import { onLiveRefresh } from '@/lib/refresh';
import { guardarTelefonoFiado, listarFiadosTodos } from './api';
import { sonarCobro } from '@/lib/sonido';
import { cobrarFiado } from './cobrar';
import { fiadosAbiertos, filtrarFiados, totalFiados } from './filtrar';
import { telefonoWhatsApp, textoFiado } from './mensaje';

export type FiadoFiltro = 'todos' | 'pendiente' | 'aldia';

export function useFiados() {
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<FiadoFiltro>('pendiente');
  const [rows, setRows] = useState<CuentaPorCobrar[]>([]);

  const cargar = async () => {
    setRows(await listarFiadosTodos());
  };

  useEffect(() => onLiveRefresh(() => void cargar()), []);

  const abrirWhatsApp = async (r: CuentaPorCobrar) => {
    let tel = (r.telefono || '').replace(/\D/g, '');
    if (!tel) {
      tel = (window.prompt('Número de WhatsApp (9 dígitos)') || '').replace(/\D/g, '');
      if (tel.length < 9) return;
      await guardarTelefonoFiado(r.id, tel);
      await cargar();
    }
    window.open(
      `https://wa.me/${telefonoWhatsApp(tel)}?text=${encodeURIComponent(textoFiado(r))}`,
      '_blank'
    );
  };

  const cobrar = async (r: CuentaPorCobrar) => {
    if (await cobrarFiado(r)) {
      sonarCobro();
      await cargar();
    }
  };

  const abiertas = useMemo(() => fiadosAbiertos(rows), [rows]);
  const porEstado = useMemo(() => {
    if (filtro === 'pendiente') return abiertas;
    if (filtro === 'aldia') return rows.filter((r) => r.estado === 'PAGADA');
    return rows;
  }, [rows, abiertas, filtro]);

  const filtradas = useMemo(
    () => ordenarCuentas(filtrarFiados(porEstado, porEstado, q)),
    [porEstado, q]
  );
  const total = useMemo(() => totalFiados(abiertas), [abiertas]);

  return { q, setQ, filtro, setFiltro, total, abiertas, filtradas, cargar, cobrar, abrirWhatsApp };
}
