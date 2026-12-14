'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ajustarStock,
  asociarCodigo,
  buscarEnCatalogo,
  cargarCatalogo,
  crearConCodigo,
  stockEn,
  sumarStock,
  type ProductoConteo,
} from '@/lib/inventario/conteo';
import { leerVideo, linterna, puedeLinterna } from '@/lib/inventario/lector';
import type { UbicacionActiva } from '@/lib/inventario/ubicacion';
import { guardarUbicacion, useUbicacion } from '@/lib/shell/ubicacion';

type Ultimo = {
  producto: ProductoConteo;
  codigo: string;
  cantidad: number;
};

const COOLDOWN_MS = 1500;

export function EscanerPantalla({ onCerrar }: { onCerrar: () => void }) {
  const ubicacion = useUbicacion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wedgeRef = useRef<HTMLInputElement>(null);
  const catalogoRef = useRef<ProductoConteo[]>([]);
  const ubicacionRef = useRef(ubicacion);
  const encolarRef = useRef<(codigo: string) => void>(() => {});
  const vistosRef = useRef<Map<string, number>>(new Map());
  const seriesRef = useRef<Set<string>>(new Set());
  const colaRef = useRef(Promise.resolve());
  const formularioRef = useRef(false);
  const [catalogo, setCatalogo] = useState<ProductoConteo[]>([]);

  const [camara, setCamara] = useState<'pidiendo' | 'live' | 'denegada'>('pidiendo');
  const [intento, setIntento] = useState(0);
  const [torchOk, setTorchOk] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [golpe, setGolpe] = useState(false);
  const [items, setItems] = useState(0);
  const [ultimo, setUltimo] = useState<Ultimo | null>(null);
  const [desconocido, setDesconocido] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<'crear' | 'asociar' | null>(null);
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [filtro, setFiltro] = useState('');
  const [manual, setManual] = useState(false);
  const [manualCodigo, setManualCodigo] = useState('');
  const [aviso, setAviso] = useState('');
  const [busy, setBusy] = useState(false);

  formularioRef.current = formulario != null;
  ubicacionRef.current = ubicacion;

  useEffect(() => {
    void cargarCatalogo().then((rows) => {
      catalogoRef.current = rows;
      setCatalogo(rows);
    });
  }, []);

  useEffect(() => {
    let cancelado = false;
    let parar: { stop: () => void } | null = null;
    const video = videoRef.current;

    void (async () => {
      setCamara('pidiendo');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (video) {
          video.srcObject = stream;
          video.muted = true;
          video.playsInline = true;
          await video.play();
        }
        const pista = stream.getVideoTracks()[0];
        setTorchOk(puedeLinterna(pista));
        setCamara('live');
        if (video) {
          parar = await leerVideo(video, (codigo) => encolarRef.current(codigo));
        }
      } catch {
        if (!cancelado) setCamara('denegada');
      }
    })();

    return () => {
      cancelado = true;
      parar?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (video) video.srcObject = null;
    };
    // encolar es estable vía ref de cola
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento]);

  useEffect(() => {
    if (manual || formulario) return;
    const enfocar = () => {
      const activo = document.activeElement;
      if (activo instanceof HTMLInputElement || activo instanceof HTMLTextAreaElement) {
        if (activo !== wedgeRef.current) return;
      }
      wedgeRef.current?.focus();
    };
    enfocar();
    const id = window.setInterval(enfocar, 800);
    return () => window.clearInterval(id);
  }, [manual, formulario]);

  function recordar(p: ProductoConteo) {
    const rows = catalogoRef.current.some((x) => x.id === p.id)
      ? catalogoRef.current.map((x) => (x.id === p.id ? p : x))
      : [p, ...catalogoRef.current];
    catalogoRef.current = rows;
    setCatalogo(rows);
  }

  function confirmar(codigo: string) {
    const ahora = Date.now();
    const previo = vistosRef.current.get(codigo.toLowerCase()) || 0;
    if (ahora - previo < COOLDOWN_MS) return false;
    vistosRef.current.set(codigo.toLowerCase(), ahora);
    setGolpe(true);
    window.setTimeout(() => setGolpe(false), 280);
    try {
      navigator.vibrate?.(80);
    } catch {
      /* sin vibración */
    }
    return true;
  }

  function encolar(raw: string) {
    const codigo = raw.trim();
    if (!codigo || formularioRef.current) return;
    colaRef.current = colaRef.current
      .then(() => aplicar(codigo))
      .catch(() => setAviso('No se pudo consultar el inventario'));
  }

  encolarRef.current = encolar;

  async function aplicar(codigo: string) {
    if (!confirmar(codigo)) return;
    setBusy(true);
    setAviso('');
    try {
      const hallazgo = await buscarEnCatalogo(codigo, catalogoRef.current);
      if (!hallazgo.ok) {
        setDesconocido(hallazgo.vendida ? null : codigo);
        setFormulario(null);
        setAviso(hallazgo.vendida ? 'Esa serie ya se vendió.' : '');
        return;
      }

      setDesconocido(null);
      setFormulario(null);
      let producto = hallazgo.producto;
      if (hallazgo.vendida) {
        setUltimo((prev) => ({
          producto,
          codigo,
          cantidad: prev?.producto.id === producto.id ? prev.cantidad : 0,
        }));
        setAviso('Esa serie ya se vendió.');
        return;
      }
      if (hallazgo.via === 'serial') {
        const serie = (hallazgo.serie || codigo).toLowerCase();
        if (seriesRef.current.has(serie)) {
          setUltimo((prev) => ({
            producto,
            codigo,
            cantidad: prev?.producto.id === producto.id ? prev.cantidad : 1,
          }));
          setAviso('Esa serie ya está en esta sesión.');
          return;
        }
        seriesRef.current.add(serie);
      } else {
        producto = await sumarStock(producto, ubicacionRef.current);
        recordar(producto);
      }

      setUltimo((prev) => ({
        producto,
        codigo,
        cantidad: prev?.producto.id === producto.id ? prev.cantidad + 1 : 1,
      }));
      setItems((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  async function masUno() {
    if (!ultimo) return;
    setBusy(true);
    try {
      const next = await sumarStock(ultimo.producto, ubicacion);
      recordar(next);
      setUltimo({ ...ultimo, producto: next, cantidad: ultimo.cantidad + 1 });
      setItems((n) => n + 1);
    } catch {
      setAviso('No se pudo sumar el stock');
    } finally {
      setBusy(false);
    }
  }

  async function menosUno() {
    if (!ultimo) return;
    if (stockEn(ultimo.producto, ubicacion) <= 0) return;
    setBusy(true);
    try {
      const next = await ajustarStock(ultimo.producto, ubicacion, -1);
      recordar(next);
      setUltimo({ ...ultimo, producto: next, cantidad: Math.max(0, ultimo.cantidad - 1) });
      setItems((n) => Math.max(0, n - 1));
    } catch {
      setAviso('No se pudo ajustar el stock');
    } finally {
      setBusy(false);
    }
  }

  async function crear() {
    if (!desconocido || !nombre.trim()) {
      setAviso('Escribe el nombre del producto');
      return;
    }
    setBusy(true);
    try {
      const producto = await crearConCodigo(desconocido, nombre, Number(precio || 0), ubicacion);
      recordar(producto);
      setUltimo({ producto, codigo: desconocido, cantidad: 1 });
      setItems((n) => n + 1);
      setDesconocido(null);
      setFormulario(null);
      setNombre('');
      setPrecio('');
    } catch {
      setAviso('No se pudo crear el producto');
    } finally {
      setBusy(false);
    }
  }

  async function asociar(producto: ProductoConteo) {
    if (!desconocido) return;
    setBusy(true);
    try {
      const next = await asociarCodigo(producto, desconocido, ubicacion);
      recordar(next);
      setUltimo({ producto: next, codigo: desconocido, cantidad: 1 });
      setItems((n) => n + 1);
      setDesconocido(null);
      setFormulario(null);
      setFiltro('');
    } catch {
      setAviso('No se pudo asociar el código');
    } finally {
      setBusy(false);
    }
  }

  async function alternarLinterna() {
    const pista = streamRef.current?.getVideoTracks()[0];
    const on = !torchOn;
    const ok = await linterna(pista, on);
    if (ok) setTorchOn(on);
  }

  function elegirLugar(lugar: UbicacionActiva) {
    guardarUbicacion(lugar);
  }

  const stock = ultimo ? stockEn(ultimo.producto, ubicacion) : 0;
  const candidatos = catalogo
    .filter((p) => {
      const q = filtro.trim().toLowerCase();
      if (!q) return true;
      return `${p.nombre} ${p.sku} ${p.barcode}`.toLowerCase().includes(q);
    })
    .slice(0, 6);

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white">
      <style>{`@keyframes escaner-linea { 0%,100%{ top: 14% } 50%{ top: 84% } }`}</style>
      <video
        ref={videoRef}
        className="absolute inset-0 h-[100vh] w-[100vw] object-cover"
        playsInline
        muted
        autoPlay
      />

      <div
        className={`pointer-events-none absolute inset-0 transition-colors duration-200 ${
          golpe ? 'bg-emerald-400/25' : 'bg-transparent'
        }`}
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-36">
        <div className="relative h-[42vh] w-[78vw] max-w-[420px]">
          <span className="absolute left-0 top-0 h-8 w-8 border-l-[3px] border-t-[3px] border-white" />
          <span className="absolute right-0 top-0 h-8 w-8 border-r-[3px] border-t-[3px] border-white" />
          <span className="absolute bottom-0 left-0 h-8 w-8 border-b-[3px] border-l-[3px] border-white" />
          <span className="absolute bottom-0 right-0 h-8 w-8 border-b-[3px] border-r-[3px] border-white" />
          <span
            className="absolute left-4 right-4 h-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
            style={{ animation: 'escaner-linea 1.6s ease-in-out infinite' }}
          />
        </div>
      </div>

      <header className="absolute inset-x-0 top-0 flex items-center gap-2 bg-black/45 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md">
        <button
          type="button"
          onClick={onCerrar}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[18px]"
          aria-label="Cerrar"
        >
          ×
        </button>
        <p className="min-w-[4.5rem] text-center text-[15px] font-semibold tabular-nums">{items}</p>
        <div className="flex flex-1 justify-center gap-1">
          {(['Tienda', 'Almacén'] as const).map((lugar) => (
            <button
              key={lugar}
              type="button"
              onClick={() => elegirLugar(lugar)}
              className={`h-9 rounded-full px-3 text-[13px] font-medium ${
                ubicacion === lugar ? 'bg-white text-black' : 'bg-white/10 text-white'
              }`}
            >
              {lugar}
            </button>
          ))}
        </div>
        {torchOk ? (
          <button
            type="button"
            onClick={() => void alternarLinterna()}
            className={`h-11 rounded-full px-3 text-[13px] font-medium ${torchOn ? 'bg-amber-300 text-black' : 'bg-white/10'}`}
          >
            Linterna
          </button>
        ) : (
          <span className="w-11" />
        )}
      </header>

      {camara === 'denegada' ? (
        <div className="absolute inset-x-6 top-28 rounded-2xl bg-black/70 p-4 text-center backdrop-blur-md">
          <p className="text-[15px] font-medium">Activa la cámara para leer códigos</p>
          <p className="mt-1 text-[13px] text-white/70">En el iPhone, Safari pide permiso la primera vez.</p>
          <button
            type="button"
            onClick={() => setIntento((n) => n + 1)}
            className="mt-3 h-11 rounded-full bg-white px-5 text-[14px] font-semibold text-black"
          >
            Usar cámara
          </button>
        </div>
      ) : null}

      <input
        ref={wedgeRef}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const valor = e.currentTarget.value;
          e.currentTarget.value = '';
          encolar(valor);
        }}
        autoCapitalize="off"
        autoComplete="off"
        spellCheck={false}
        aria-label="Lector de pistola"
        className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
      />

      <section className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-black/80 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-md">
        {aviso ? <p className="mb-2 text-[13px] text-amber-200">{aviso}</p> : null}

        {desconocido ? (
          <div className="mb-3 rounded-2xl bg-white p-4 text-[#1A1A1A]">
            <p className="text-[13px] font-medium text-[#616161]">Código no registrado</p>
            <p className="mt-1 break-all font-mono text-[16px] font-semibold">{desconocido}</p>
            {formulario === 'crear' ? (
              <div className="mt-3 space-y-2">
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre"
                  className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[15px] outline-none"
                />
                <input
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  inputMode="decimal"
                  placeholder="Precio"
                  className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[15px] outline-none tabular-nums"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void crear()}
                  className="h-11 w-full rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white disabled:opacity-50"
                >
                  Guardar producto
                </button>
              </div>
            ) : formulario === 'asociar' ? (
              <div className="mt-3">
                <input
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                  placeholder="Buscar producto"
                  className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[15px] outline-none"
                />
                <div className="mt-2 max-h-40 space-y-1 overflow-auto">
                  {candidatos.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={busy}
                      onClick={() => void asociar(p)}
                      className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-[#F1F2F4]"
                    >
                      <span className="truncate text-[14px] font-medium">{p.nombre}</span>
                      <span className="ml-3 shrink-0 font-mono text-[12px] text-[#616161]">{p.sku || p.barcode}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setFormulario('crear')}
                  className="h-11 rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white"
                >
                  Crear producto con este código
                </button>
                <button
                  type="button"
                  onClick={() => setFormulario('asociar')}
                  className="h-11 rounded-xl bg-[#F1F2F4] text-[14px] font-medium"
                >
                  Asociar a producto existente
                </button>
              </div>
            )}
          </div>
        ) : ultimo ? (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold">{ultimo.producto.nombre}</p>
              <p className="mt-0.5 truncate font-mono text-[12px] text-white/70">{ultimo.codigo}</p>
              <p className="mt-1 text-[13px] text-white/80">
                Stock en {ubicacion}{' '}
                <span className="tabular-nums font-semibold text-white">{stock}</span>
                <span className="mx-1 text-white/40">·</span>
                sesión <span className="tabular-nums">{ultimo.cantidad}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={busy || stock <= 0}
                onClick={() => void menosUno()}
                className="h-11 w-11 rounded-full bg-white/10 text-[20px] disabled:opacity-40"
                aria-label="Restar uno"
              >
                −
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void masUno()}
                className="h-11 rounded-full bg-white px-4 text-[14px] font-semibold text-black disabled:opacity-50"
              >
                +1
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[14px] text-white/70">
            {camara === 'live' ? 'Apunta al código. La lectura es continua.' : 'Preparando la cámara…'}
          </p>
        )}

        {manual ? (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              encolar(manualCodigo);
              setManualCodigo('');
              setManual(false);
            }}
          >
            <input
              value={manualCodigo}
              onChange={(e) => setManualCodigo(e.target.value)}
              autoFocus
              placeholder="Código"
              className="h-11 flex-1 rounded-xl bg-white px-3 font-mono text-[15px] text-black outline-none"
            />
            <button type="submit" className="h-11 rounded-xl bg-white/15 px-4 text-[14px] font-medium">
              Buscar
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setManual(true)}
            className="mt-3 text-[12px] text-white/60 underline-offset-2 hover:underline"
          >
            Ingresar código manual
          </button>
        )}
      </section>
    </div>
  );
}
