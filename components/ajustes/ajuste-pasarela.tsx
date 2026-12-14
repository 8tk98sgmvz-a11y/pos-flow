'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AjusteSwitch } from '@/components/ajustes/ajuste-switch';
import {
  estadoConexion,
  guardarPasarela,
  listarPasarelas,
  NOMBRES_PASARELA,
  probarPasarela,
  type EstadoConexion,
  type ModoPasarela,
  type PasarelaPublica,
  type ProveedorPago,
} from '@/lib/services/pagos';

const BADGE: Record<EstadoConexion, { texto: string; clase: string }> = {
  activo: { texto: 'Conectado', clase: 'bg-[#CDFEE1] text-[#0C5132]' },
  manual: { texto: 'Conectado', clase: 'bg-[#CDFEE1] text-[#0C5132]' },
  sandbox: { texto: 'Sandbox', clase: 'bg-[#FFEF9D] text-[#4F4700]' },
  desconectado: { texto: 'No conectado', clase: 'bg-[#E4E5E7] text-[#616161]' },
};

const AYUDA: Record<ProveedorPago, string> = {
  izipay: 'Código de comercio, clave API, clave HASH y clave pública RSA.',
  culqi: 'Llave pública y llave secreta.',
  manual: 'El terminal ya cobró. Anota la comisión y la cuenta donde te depositan.',
};

type Borrador = {
  modo: ModoPasarela;
  activo: boolean;
  shopId: string;
  publicKey: string;
  secreto: string;
  llaveRsa: string;
  comisionPct: string;
  cuentaBanco: string;
};

function aBorrador(p: PasarelaPublica): Borrador {
  const modo: ModoPasarela =
    p.proveedor === 'manual' ? 'manual' : p.modo === 'produccion' ? 'produccion' : 'sandbox';
  return {
    modo,
    activo: p.activo,
    shopId: p.shopId,
    publicKey: p.publicKey,
    secreto: '',
    llaveRsa: p.llaveRsa,
    comisionPct: String(p.comisionPct),
    cuentaBanco: p.cuentaBanco,
  };
}

function Insignia({ estado }: { estado: EstadoConexion }) {
  const badge = BADGE[estado];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[12px] font-medium leading-5 ${badge.clase}`}>
      {badge.texto}
    </span>
  );
}

function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-[#202223]">{label}</span>
      {children}
    </label>
  );
}

const control =
  'h-9 w-full rounded-lg border border-[#C9CCCF] bg-white px-3 text-[13px] text-[#202223] outline-none [color-scheme:light] placeholder:text-[#8C9196] focus:border-[#1A1A1A] focus:shadow-[0_0_0_1px_#1A1A1A]';

export function AjustePasarela() {
  const [lista, setLista] = useState<PasarelaPublica[]>([]);
  const [borrador, setBorrador] = useState<Record<string, Borrador>>({});
  const [abierta, setAbierta] = useState<ProveedorPago | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    listarPasarelas()
      .then((filas) => {
        if (!vivo) return;
        setLista(filas);
        setBorrador(Object.fromEntries(filas.map((p) => [p.proveedor, aBorrador(p)])));
        const activa = filas.find((p) => p.activo);
        setAbierta((actual) => actual || activa?.proveedor || filas[0]?.proveedor || null);
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No se pudieron leer las pasarelas');
      });
    return () => {
      vivo = false;
    };
  }, []);

  const poner = (id: ProveedorPago, patch: Partial<Borrador>) => {
    setBorrador((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  };

  const guardar = async (id: ProveedorPago) => {
    const d = borrador[id];
    if (!d) return;
    setOcupado('guardar');
    setAviso(null);
    try {
      const guardada = await guardarPasarela({
        proveedor: id,
        modo: id === 'manual' ? 'manual' : d.modo,
        activo: d.activo,
        shopId: d.shopId,
        publicKey: d.publicKey,
        secreto: d.secreto,
        llaveRsa: d.llaveRsa,
        comisionPct: Number(d.comisionPct || 0),
        cuentaBanco: d.cuentaBanco,
      });
      setLista((prev) =>
        prev.map((p) => {
          if (p.proveedor === id) return guardada;
          if (!guardada.activo) return p;
          return { ...p, activo: false, estadoConexion: estadoConexion({ ...p, activo: false }) };
        })
      );
      setBorrador((prev) => {
        const next = { ...prev, [id]: aBorrador(guardada) };
        if (guardada.activo) {
          for (const key of Object.keys(next)) {
            if (key !== id && next[key]) next[key] = { ...next[key], activo: false };
          }
        }
        return next;
      });
      setAviso({
        ok: true,
        texto: guardada.activo ? 'Guardado. Esta pasarela cobra la tarjeta en el POS.' : 'Guardado.',
      });
    } catch (e) {
      setAviso({ ok: false, texto: e instanceof Error ? e.message : 'No se pudo guardar' });
    } finally {
      setOcupado('');
    }
  };

  const probar = async (id: ProveedorPago) => {
    const d = borrador[id];
    if (!d) return;
    setOcupado('probar');
    setAviso(null);
    try {
      const res = await probarPasarela({
        proveedor: id,
        modo: d.modo,
        shopId: d.shopId,
        publicKey: d.publicKey,
        secreto: d.secreto,
      });
      setAviso({ ok: true, texto: res.mensaje });
    } catch (e) {
      setAviso({ ok: false, texto: e instanceof Error ? e.message : 'La prueba falló' });
    } finally {
      setOcupado('');
    }
  };

  const actual = lista.find((p) => p.proveedor === abierta) || null;
  const draft = actual ? borrador[actual.proveedor] : null;
  const estadoBorrador = actual && draft
    ? estadoConexion({
        proveedor: actual.proveedor,
        activo: draft.activo,
        modo: draft.modo,
        shopId: draft.shopId,
        publicKey: draft.publicKey,
        secretoConfigurado: actual.secretoConfigurado || Boolean(draft.secreto.trim()),
        llaveRsa: draft.llaveRsa,
      })
    : 'desconectado';

  return (
    <section className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="overflow-hidden rounded-xl border border-[#E3E3E3] bg-white">
        <p className="border-b border-[#E3E3E3] px-4 py-3 text-[13px] leading-5 text-[#616161]">
          Solo una cobra la tarjeta en el POS.
        </p>
        {error ? <p className="px-4 py-3 text-[13px] text-[#8E1F0B]">{error}</p> : null}
        {lista.length === 0 && !error
          ? [0, 1, 2].map((i) => <div key={i} className="h-[58px] animate-pulse border-b border-[#E3E3E3] bg-[#F6F6F7] last:border-0" />)
          : null}
        {lista.map((p) => {
          const seleccionado = p.proveedor === abierta;
          return (
            <button
              key={p.proveedor}
              type="button"
              onClick={() => {
                setAbierta(p.proveedor);
                setAviso(null);
              }}
              className={`flex w-full items-center justify-between gap-3 border-b border-[#E3E3E3] px-4 py-3 text-left last:border-0 ${
                seleccionado ? 'bg-[#F7F7F7]' : 'bg-white hover:bg-[#FAFAFA]'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-5 text-[#202223]">{NOMBRES_PASARELA[p.proveedor]}</span>
                <span className="mt-0.5 block text-[12px] text-[#616161]">{p.activo ? 'Usada en el POS' : 'En pausa'}</span>
              </span>
              <Insignia estado={p.estadoConexion} />
            </button>
          );
        })}
      </div>

      {actual && draft ? (
        <form
          className="rounded-xl border border-[#E3E3E3] bg-white"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ocupado) void guardar(actual.proveedor);
          }}
        >
          <header className="flex items-start justify-between gap-3 border-b border-[#E3E3E3] px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[#202223]">{actual.nombre}</h2>
              <p className="mt-0.5 text-[13px] leading-5 text-[#616161]">{AYUDA[actual.proveedor]}</p>
            </div>
            <Insignia estado={estadoBorrador} />
          </header>

          <div className="space-y-4 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-[#202223]">Usar en el POS</p>
              <AjusteSwitch
                label={`Activar ${actual.nombre}`}
                checked={draft.activo}
                onChange={(activo) => poner(actual.proveedor, { activo })}
              />
            </div>

            {actual.proveedor !== 'manual' ? (
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-[#202223]">Entorno</p>
                <div className="inline-flex rounded-lg bg-[#F1F1F1] p-0.5">
                  {(['sandbox', 'produccion'] as const).map((modo) => (
                    <button
                      key={modo}
                      type="button"
                      onClick={() => poner(actual.proveedor, { modo })}
                      className={`h-8 rounded-md px-3 text-[13px] font-medium ${
                        draft.modo === modo ? 'bg-white text-[#202223] shadow-[0_1px_0_rgba(0,0,0,0.06)]' : 'text-[#616161]'
                      }`}
                    >
                      {modo === 'sandbox' ? 'Sandbox' : 'Producción'}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {actual.proveedor !== 'manual' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo label={actual.proveedor === 'izipay' ? 'Código de comercio' : 'Código de comercio (opcional)'}>
                  <input className={control} value={draft.shopId} autoComplete="off" onChange={(e) => poner(actual.proveedor, { shopId: e.target.value })} />
                </Campo>
                <Campo label={actual.proveedor === 'culqi' ? 'Llave pública' : 'Clave API'}>
                  <input className={control} value={draft.publicKey} autoComplete="off" onChange={(e) => poner(actual.proveedor, { publicKey: e.target.value })} />
                </Campo>
                <div className="sm:col-span-2">
                  <Campo label={actual.proveedor === 'culqi' ? 'Llave secreta' : 'Clave HASH'}>
                    <input
                      className={control}
                      type="password"
                      autoComplete="new-password"
                      value={draft.secreto}
                      onChange={(e) => poner(actual.proveedor, { secreto: e.target.value })}
                    />
                  </Campo>
                  <p className="mt-1.5 text-[12px] leading-4 text-[#616161]">
                    {actual.secretoConfigurado
                      ? 'Hay una clave en el servidor. Déjala en blanco para conservarla.'
                      : 'Se guarda cifrada y no vuelve a esta pantalla.'}
                  </p>
                </div>
                {actual.proveedor === 'izipay' ? (
                  <div className="sm:col-span-2">
                    <Campo label="Clave pública RSA">
                      <textarea
                        className={`${control} h-20 py-2 font-mono text-[12px]`}
                        value={draft.llaveRsa}
                        autoComplete="off"
                        onChange={(e) => poner(actual.proveedor, { llaveRsa: e.target.value })}
                      />
                    </Campo>
                    <p className="mt-1.5 text-[12px] leading-4 text-[#616161]">
                      La usa el formulario de pago. Está en el panel de Izipay, en Desarrolladores.
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label="Comisión (%)">
                <input
                  className={`${control} tabular-nums`}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  inputMode="decimal"
                  value={draft.comisionPct}
                  onChange={(e) => poner(actual.proveedor, { comisionPct: e.target.value })}
                />
              </Campo>
              <Campo label="Cuenta de liquidación">
                <input
                  className={control}
                  value={draft.cuentaBanco}
                  autoComplete="off"
                  onChange={(e) => poner(actual.proveedor, { cuentaBanco: e.target.value })}
                />
              </Campo>
            </div>

            {actual.proveedor !== 'manual' ? (
              <Campo label="URL del webhook">
                <span className="flex gap-2">
                  <input className={control} readOnly value={actual.urlWebhook || actual.rutaWebhook} />
                  <button
                    type="button"
                    className="h-9 shrink-0 rounded-lg border border-[#C9CCCF] bg-white px-3 text-[13px] font-medium text-[#202223] hover:bg-[#F6F6F7]"
                    onClick={() => {
                      const url = actual.urlWebhook || actual.rutaWebhook;
                      void navigator.clipboard?.writeText(url).then(
                        () => setAviso({ ok: true, texto: 'URL copiada.' }),
                        () => setAviso({ ok: false, texto: url })
                      );
                    }}
                  >
                    Copiar
                  </button>
                </span>
              </Campo>
            ) : null}

            {aviso ? (
              <p
                className={`rounded-lg px-3 py-2 text-[13px] leading-5 ${aviso.ok ? 'bg-[#CDFEE1] text-[#0C5132]' : 'bg-[#FEE9E8] text-[#8E1F0B]'}`}
                role="status"
              >
                {aviso.texto}
              </p>
            ) : null}
          </div>

          <footer className="flex flex-wrap justify-end gap-2 border-t border-[#E3E3E3] px-4 py-3">
            {actual.proveedor !== 'manual' ? (
              <button
                type="button"
                className="h-9 rounded-lg border border-[#C9CCCF] bg-white px-3 text-[13px] font-medium text-[#202223] hover:bg-[#F6F6F7] disabled:opacity-60"
                disabled={ocupado !== ''}
                onClick={() => void probar(actual.proveedor)}
              >
                {ocupado === 'probar' ? 'Probando…' : 'Probar conexión'}
              </button>
            ) : null}
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#1A1A1A] px-3 text-[13px] font-medium text-white hover:bg-black disabled:opacity-60"
              disabled={ocupado !== ''}
            >
              {ocupado === 'guardar' ? 'Guardando…' : 'Guardar'}
            </button>
          </footer>
        </form>
      ) : null}
    </section>
  );
}
