'use client';

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FlujoShell } from '@/components/dashboard/flujo-shell';
import { FastBackLink } from '@/components/shell/FastBackLink';
import { Button, Text } from '@/components/ui';
import { FLUJO_RUTAS } from '@/lib/flujo/rutas';
import { leerPreferencias } from '@/lib/ajustes/preferencias';
import { diaNegocio } from '@/lib/money';
import {
  setSonidoFiltro,
  sonarAbrirSelector,
  sonarAplicarFiltro,
  sonarConfirmarFecha,
  sonarLimpiarFiltro,
  sonarTick,
} from '@/lib/sonido';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Setiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const ANIO_MIN = 1990;
const ANIO_MAX = 2045;
const ANIOS = Array.from({ length: ANIO_MAX - ANIO_MIN + 1 }, (_, i) => ANIO_MIN + i);
const ALTO = 40;
const COPIAS = 5;
const UMBRAL_RUEDA = 40;

function diasEnMes(anio: number, mes: number) {
  return new Date(anio, mes + 1, 0).getDate();
}

function aIso(dia: number, mes: number, anio: number) {
  return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function aTexto(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function partes(iso: string) {
  const base = iso || diaNegocio();
  const [y, m, d] = base.split('-').map(Number);
  return { dia: d, mes: m - 1, anio: y };
}

function Triangulo() {
  return <span className="block h-0 w-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-current" />;
}

function Rueda({
  items,
  index,
  onChange,
  continuo = false,
}: {
  items: string[];
  index: number;
  onChange: (indice: number) => void;
  continuo?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const propio = useRef(false);
  const saltando = useRef(false);
  const acumulado = useRef(0);
  const destinoRef = useRef(0);
  const largo = items.length;
  const medio = Math.floor(COPIAS / 2);
  const lista = continuo ? Array.from({ length: COPIAS }, () => items).flat() : items;
  const centro = continuo ? medio * largo + index : index;
  const datos = useRef({ largo, continuo, medio });
  datos.current = { largo, continuo, medio };

  const elegir = (posicion: number) => {
    destinoRef.current = posicion;
    const real = continuo ? ((posicion % largo) + largo) % largo : posicion;
    if (real === index) return;
    propio.current = true;
    onChange(real);
    sonarTick();
  };
  const elegirRef = useRef(elegir);
  elegirRef.current = elegir;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || largo === 0) return;
    if (propio.current) {
      propio.current = false;
      return;
    }
    destinoRef.current = centro;
    saltando.current = true;
    el.scrollTop = centro * ALTO;
    saltando.current = false;
  }, [centro, largo]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const paso = (direccion: number) => {
      const { largo: n, continuo: ciclo, medio: mid } = datos.current;
      if (n === 0 || direccion === 0) return;
      let pos = destinoRef.current + direccion;
      if (ciclo) {
        if (pos < n || pos >= n * (COPIAS - 1)) {
          const real = ((pos % n) + n) % n;
          pos = mid * n + real;
        }
      } else {
        pos = Math.max(0, Math.min(n - 1, pos));
      }
      if (pos === destinoRef.current) return;
      const nodo = ref.current;
      if (!nodo) return;
      saltando.current = true;
      nodo.scrollTop = pos * ALTO;
      saltando.current = false;
      elegirRef.current(pos);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const crudo = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      if (!crudo) return;
      if (e.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(crudo) >= UMBRAL_RUEDA) {
        acumulado.current = 0;
        paso(Math.sign(crudo));
        return;
      }
      acumulado.current += crudo;
      if (Math.abs(acumulado.current) < UMBRAL_RUEDA) return;
      const direccion = Math.sign(acumulado.current);
      acumulado.current = 0;
      paso(direccion);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div
      ref={ref}
      onScroll={(e) => {
        if (saltando.current || largo === 0) return;
        const el = e.currentTarget;
        let pos = Math.round(el.scrollTop / ALTO);
        if (continuo) {
          if (pos < largo || pos >= largo * (COPIAS - 1)) {
            const real = ((pos % largo) + largo) % largo;
            pos = medio * largo + real;
            saltando.current = true;
            el.scrollTop = pos * ALTO;
            saltando.current = false;
          }
        } else {
          pos = Math.max(0, Math.min(largo - 1, pos));
        }
        elegir(pos);
      }}
      className="snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ height: ALTO * 5, scrollSnapType: 'y mandatory' }}
    >
      <div style={{ height: ALTO * 2, scrollSnapAlign: 'none' }} />
      {lista.map((item, i) => {
        const lejos = Math.abs(i - centro);
        return (
          <button
            key={`${i}-${item}`}
            type="button"
            onClick={() => {
              const real = continuo ? i % largo : i;
              const destino = continuo ? medio * largo + real : i;
              ref.current?.scrollTo({ top: destino * ALTO, behavior: 'smooth' });
              elegir(destino);
            }}
            className="flex w-full snap-center items-center justify-center text-[16px]"
            style={{
              height: ALTO,
              scrollSnapAlign: 'center',
              opacity: lejos === 0 ? 1 : lejos === 1 ? 0.45 : 0.2,
              fontWeight: lejos === 0 ? 600 : 400,
            }}
          >
            {item}
          </button>
        );
      })}
      <div style={{ height: ALTO * 2, scrollSnapAlign: 'none' }} />
    </div>
  );
}

function Selector({
  titulo,
  valor,
  onListo,
}: {
  titulo: string;
  valor: string;
  onListo: (iso: string) => boolean;
}) {
  const inicio = partes(valor);
  const [dia, setDia] = useState(inicio.dia);
  const [mes, setMes] = useState(inicio.mes);
  const [anio, setAnio] = useState(inicio.anio);
  const max = diasEnMes(anio, mes);
  const diaSeguro = Math.min(dia, max);

  useEffect(() => {
    if (dia > max) setDia(max);
  }, [dia, max]);

  return (
    <div className="glass-card mt-ds-4 p-ds-3">
      <Text variant="caption" className="mb-ds-2 block text-center">
        {titulo}
      </Text>
      <div className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 rounded-ds-md bg-[rgb(255_255_255_/_0.06)]"
          style={{ height: ALTO }}
        />
        <div className="relative grid grid-cols-3">
          <Rueda
            continuo
            items={Array.from({ length: max }, (_, i) => String(i + 1))}
            index={diaSeguro - 1}
            onChange={(i) => setDia(i + 1)}
          />
          <Rueda continuo items={MESES} index={mes} onChange={setMes} />
          <Rueda
            items={ANIOS.map(String)}
            index={Math.max(0, ANIOS.indexOf(anio))}
            onChange={(i) => setAnio(ANIOS[i])}
          />
        </div>
      </div>
      <Button
        type="button"
        variant="primary"
        className="mt-ds-3 h-10 w-full"
        onClick={() => {
          if (onListo(aIso(diaSeguro, mes, anio))) sonarConfirmarFecha();
        }}
      >
        Listo
      </Button>
    </div>
  );
}

function Campo({
  label,
  valor,
  activo,
  onAbrir,
}: {
  label: string;
  valor: string;
  activo: boolean;
  onAbrir: () => void;
}) {
  return (
    <div>
      <p className="mb-ds-2 text-left text-caption text-muted">{label}</p>
      <button
        type="button"
        aria-expanded={activo}
        aria-label={label}
        onClick={onAbrir}
        className={`glass-field flex h-11 w-full items-center justify-between px-ds-3 text-left text-[15px] ${
          activo ? 'glass-field-active' : ''
        }`}
      >
        <span className={valor ? 'text-foreground' : 'text-subtle'}>{valor ? aTexto(valor) : 'dd/mm/aaaa'}</span>
        <span className="text-subtle">
          <Triangulo />
        </span>
      </button>
    </div>
  );
}

function FiltrarMovimientos() {
  const params = useSearchParams();
  const router = useRouter();
  const [desde, setDesde] = useState(params.get('desde') || '');
  const [hasta, setHasta] = useState(params.get('hasta') || '');
  const [abierto, setAbierto] = useState<'desde' | 'hasta' | null>(null);
  const [error, setError] = useState('');
  const [sonido, setSonido] = useState(true);

  useEffect(() => {
    setSonido(leerPreferencias().sonido);
  }, []);

  useEffect(() => {
    setSonidoFiltro(sonido);
    return () => setSonidoFiltro(true);
  }, [sonido]);

  const abrir = (cual: 'desde' | 'hasta') => {
    if (abierto !== cual) sonarAbrirSelector();
    setAbierto(cual);
  };

  const confirmar = (iso: string) => {
    if (abierto === 'hasta' && desde && iso < desde) {
      setError('Hasta no puede ser anterior a Desde.');
      return false;
    }
    if (abierto === 'desde' && hasta && iso > hasta) {
      setError('Desde no puede ser posterior a Hasta.');
      return false;
    }
    setError('');
    if (abierto === 'desde') setDesde(iso);
    if (abierto === 'hasta') setHasta(iso);
    setAbierto(null);
    return true;
  };

  const aplicar = () => {
    if (desde && hasta && hasta < desde) {
      setError('Hasta no puede ser anterior a Desde.');
      return;
    }
    sonarAplicarFiltro();
    if (!desde && !hasta) {
      router.push('/flujo-de-caja/movimientos');
      return;
    }
    const inicio = desde || hasta;
    const fin = hasta || desde;
    router.push(`/flujo-de-caja/movimientos?desde=${inicio}&hasta=${fin}`);
  };

  return (
    <FlujoShell title="Filtrar">
      <FastBackLink href={FLUJO_RUTAS.movimientos}>← Movimientos</FastBackLink>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          aplicar();
        }}
        className="mx-auto mt-4 flex w-full max-w-lg min-h-[calc(100dvh-10rem)] flex-col md:min-h-[calc(100dvh-6.5rem)]"
      >
        <div className="flex flex-1 flex-col">
          <div className="mb-ds-2 flex justify-end">
            <button
              type="button"
              role="switch"
              aria-checked={sonido}
              onClick={() => setSonido((activo) => !activo)}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-muted"
            >
              Sonido
              <span className={`relative h-5 w-8 rounded-full ${sonido ? 'glass-switch-on' : 'glass-switch'}`}>
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white ${sonido ? 'left-3.5' : 'left-0.5'}`}
                />
              </span>
            </button>
          </div>
          <Text as="h2" variant="headline" className="w-full text-center">
            Filtrar tus movimientos
          </Text>
          <Text variant="caption" className="mt-ds-2 w-full text-center">
            Elige la fecha que desees consultar
          </Text>
          <div className="mt-ds-8 grid grid-cols-2 gap-ds-3">
            <Campo label="Desde" valor={desde} activo={abierto === 'desde'} onAbrir={() => abrir('desde')} />
            <Campo label="Hasta" valor={hasta} activo={abierto === 'hasta'} onAbrir={() => abrir('hasta')} />
          </div>
          {abierto && (
            <Selector
              key={abierto}
              titulo={abierto === 'desde' ? 'Desde' : 'Hasta'}
              valor={abierto === 'desde' ? desde : hasta}
              onListo={confirmar}
            />
          )}
          {error ? <p className="mt-ds-3 text-center text-caption text-danger">{error}</p> : null}
        </div>
        <Button type="submit" variant="primary" className="mx-auto mt-ds-6 h-11 w-full max-w-xs">
          Filtrar
        </Button>
        <button
          type="button"
          onClick={() => {
            setDesde('');
            setHasta('');
            setError('');
            setAbierto(null);
            sonarLimpiarFiltro();
          }}
          className="mx-auto mt-ds-3 mb-ds-2 text-[13px] font-medium text-muted"
        >
          Limpiar búsqueda
        </button>
      </form>
    </FlujoShell>
  );
}

export default function FiltrarMovimientosPage() {
  return (
    <Suspense fallback={null}>
      <FiltrarMovimientos />
    </Suspense>
  );
}
