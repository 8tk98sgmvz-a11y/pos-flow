'use client';

import { useEffect, useRef, useState } from 'react';
import { listarUnidades, type Unidad } from '@/lib/imei';
import {
  crearConCodigo,
  cargarCatalogo,
  persistirProducto,
  stockEn,
  vincularCodigo,
  type ProductoConteo,
} from '@/lib/inventario/conteo';
import { aplicarZoom, enfocarContinuo, leerVideo, linterna, puedeLinterna } from '@/lib/inventario/lector';
import {
  agregarAporte,
  deshacerUltimo,
  diferenciasConteo,
  esCantidad,
  fijarCantidad,
  otraUbicacion,
  resolverLectura,
  subtotalSesion,
  totalSesion,
  unidadesContadas,
  type Aporte,
  type LineaSesion,
  type ModoEscaner,
} from '@/lib/inventario/sesion-escaner';
import type { UbicacionActiva } from '@/lib/inventario/ubicacion';
import { crearTransferencia } from '@/lib/transferencias';
import { prepararFeedback, triggerFeedback } from '@/lib/feedback';
import { prepararSonido } from '@/lib/sonido';
import { guardarUbicacion, useUbicacion } from '@/lib/shell/ubicacion';

const COOLDOWN_MS = 1200;

const MODOS: { id: ModoEscaner; label: string }[] = [
  { id: 'venta', label: 'Venta' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'conteo', label: 'Conteo' },
  { id: 'traslado', label: 'Traslado' },
];

type EventoVenta = { producto: ProductoConteo; delta: number; precio: number };

export function EscanerPantalla({
  onCerrar,
  onAgregarVenta,
  onConfirmarVenta,
  modoInicial = 'ingreso',
}: {
  onCerrar: () => void;
  onAgregarVenta?: (evento: EventoVenta) => void;
  onConfirmarVenta?: (lineas: LineaSesion[]) => void;
  modoInicial?: ModoEscaner;
}) {
  const ubicacion = useUbicacion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wedgeRef = useRef<HTMLInputElement>(null);
  const nombreRef = useRef<HTMLInputElement>(null);
  const zoomRef = useRef<1 | 2>(1);
  const zoomHwRef = useRef(false);
  const catalogoRef = useRef<ProductoConteo[]>([]);
  const unidadesRef = useRef<Unidad[]>([]);
  const ubicacionRef = useRef(ubicacion);
  const modoRef = useRef<ModoEscaner>(modoInicial);
  const lineasRef = useRef<LineaSesion[]>([]);
  const esperandoRef = useRef<ProductoConteo | null>(null);
  const encolarRef = useRef<(codigo: string) => void>(() => {});
  const ventaRef = useRef(onAgregarVenta);
  const vistosRef = useRef<Map<string, number>>(new Map());
  const formularioRef = useRef(false);
  const [catalogo, setCatalogo] = useState<ProductoConteo[]>([]);
  const [modo, setModo] = useState<ModoEscaner>(modoInicial);
  const [lineas, setLineas] = useState<LineaSesion[]>([]);
  const [esperando, setEsperando] = useState<ProductoConteo | null>(null);
  const [camara, setCamara] = useState<'pidiendo' | 'live' | 'denegada'>('pidiendo');
  const [intento, setIntento] = useState(0);
  const [torchOk, setTorchOk] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [golpe, setGolpe] = useState('');
  const [desconocido, setDesconocido] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<'crear' | 'asociar' | null>(null);
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [stockInicial, setStockInicial] = useState('1');
  const [zoom, setZoom] = useState<1 | 2>(1);
  const [zoomHw, setZoomHw] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [manual, setManual] = useState(false);
  const [manualCodigo, setManualCodigo] = useState('');
  const [editCantidad, setEditCantidad] = useState('');
  const [revision, setRevision] = useState(false);
  const [aviso, setAviso] = useState('');
  const [busy, setBusy] = useState(false);

  formularioRef.current = formulario != null;
  ubicacionRef.current = ubicacion;
  modoRef.current = modo;
  lineasRef.current = lineas;
  esperandoRef.current = esperando;
  ventaRef.current = onAgregarVenta;

  useEffect(() => {
    void Promise.all([cargarCatalogo(), listarUnidades()]).then(([rows, unidades]) => {
      catalogoRef.current = rows;
      unidadesRef.current = unidades;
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
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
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
        await enfocarContinuo(pista);
        const hw = await aplicarZoom(pista, zoomRef.current);
        zoomHwRef.current = hw;
        setZoomHw(hw);
        setTorchOk(puedeLinterna(pista));
        setCamara('live');
        if (video) {
          parar = await leerVideo(video, (codigo) => encolarRef.current(codigo), () =>
            zoomRef.current === 2 && !zoomHwRef.current ? 2 : 1
          );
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
  }, [intento]);

  useEffect(() => {
    zoomRef.current = zoom;
    const pista = streamRef.current?.getVideoTracks()[0];
    void aplicarZoom(pista, zoom).then((hw) => {
      zoomHwRef.current = hw;
      setZoomHw(hw);
    });
  }, [zoom]);

  useEffect(() => {
    if (formulario !== 'crear') return;
    const id = window.setTimeout(() => nombreRef.current?.focus(), 40);
    return () => window.clearTimeout(id);
  }, [formulario]);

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
    setLineas((prev) => prev.map((l) => (l.producto.id === p.id ? { ...l, producto: p } : l)));
  }

  function pulso(codigo: string) {
    prepararSonido();
    prepararFeedback();
    setGolpe(codigo);
    window.setTimeout(() => setGolpe((actual) => (actual === codigo ? '' : actual)), 700);
    try {
      navigator.vibrate?.(80);
    } catch {
      /* sin vibración */
    }
  }

  function reflejarVenta(producto: ProductoConteo, aporte: Aporte, signo: 1 | -1) {
    if (modoRef.current !== 'venta') return;
    const precio = aporte.importe > 0 ? aporte.importe : producto.precio;
    const delta = signo * (aporte.pesoKg > 0 ? aporte.pesoKg : aporte.cantidad || 1);
    ventaRef.current?.({ producto, delta, precio });
  }

  function cabe(producto: ProductoConteo, extra: number) {
    if (modoRef.current !== 'venta') return true;
    const ya = lineasRef.current.find((l) => l.producto.id === producto.id);
    const usado = ya ? unidadesContadas(ya) : 0;
    return stockEn(producto, ubicacionRef.current) + 1e-9 >= usado + extra;
  }

  function aceptar(producto: ProductoConteo, aporte: Aporte, texto: string, stockYaIncluye = 0) {
    if (!cabe(producto, aporte.pesoKg > 0 ? aporte.pesoKg : aporte.cantidad)) {
      setAviso(`Sin stock en ${ubicacionRef.current}`);
      return;
    }
    setLineas((prev) => agregarAporte(prev, producto, aporte, stockYaIncluye));
    setEsperando(null);
    setDesconocido(null);
    setFormulario(null);
    setRevision(false);
    setAviso(texto);
    reflejarVenta(producto, aporte, 1);
  }

  function encolar(raw: string) {
    const codigo = raw.trim();
    if (!codigo || formularioRef.current) return;
    const ahora = Date.now();
    const previo = vistosRef.current.get(codigo.toLowerCase()) || 0;
    if (ahora - previo < COOLDOWN_MS) return;
    vistosRef.current.set(codigo.toLowerCase(), ahora);
    pulso(codigo);
    const lectura = resolverLectura({
      codigo,
      catalogo: catalogoRef.current,
      unidades: unidadesRef.current,
      esperando: esperandoRef.current,
      lineas: lineasRef.current,
      modo: modoRef.current,
    });
    if (!lectura.ok) {
      if (lectura.motivo === 'desconocido') {
        setEsperando(null);
        setDesconocido(lectura.codigo);
        setFormulario(null);
        setAviso('');
        triggerFeedback('scan_warning');
        return;
      }
      setAviso(lectura.texto);
      triggerFeedback('scan_warning');
      return;
    }
    if ('pideSerie' in lectura) {
      setEsperando(lectura.pideSerie);
      setDesconocido(null);
      setAviso(lectura.texto);
      triggerFeedback('scan_success');
      return;
    }
    aceptar(lectura.producto, lectura.aporte, lectura.texto);
    triggerFeedback('scan_success');
  }

  encolarRef.current = encolar;

  function deshacer() {
    const { lineas: next, aporte, producto } = deshacerUltimo(lineasRef.current);
    if (aporte && producto) reflejarVenta(producto, aporte, -1);
    setLineas(next);
  }

  function sumarCantidad(delta: number) {
    const ultima = lineas[lineas.length - 1];
    if (!ultima || !esCantidad(ultima)) return;
    if (delta > 0 && !cabe(ultima.producto, delta)) {
      setAviso(`Sin stock en ${ubicacion}`);
      return;
    }
    if (delta < 0) {
      const qty = Math.max(0, ultima.cantidad + delta);
      reflejarVenta(ultima.producto, { cantidad: 1, pesoKg: 0, importe: 0 }, -1);
      setLineas(fijarCantidad(lineas, ultima.producto.id, qty));
      return;
    }
    aceptar(ultima.producto, { cantidad: delta, pesoKg: 0, importe: 0 }, ultima.producto.nombre);
  }

  function guardarCantidad() {
    const ultima = lineas[lineas.length - 1];
    if (!ultima || !esCantidad(ultima) || !editCantidad.trim()) return;
    const qty = Math.max(0, Math.round(Number(editCantidad || 0)));
    const delta = qty - ultima.cantidad;
    if (delta > 0 && !cabe(ultima.producto, delta)) {
      setAviso(`Sin stock en ${ubicacion}`);
      return;
    }
    if (delta !== 0) reflejarVenta(ultima.producto, { cantidad: Math.abs(delta), pesoKg: 0, importe: 0 }, delta > 0 ? 1 : -1);
    setLineas(fijarCantidad(lineas, ultima.producto.id, qty));
    setEditCantidad('');
  }

  function cambiarModo(siguiente: ModoEscaner) {
    if (siguiente === modo) return;
    if (lineas.length) {
      setAviso('Confirma o deshaz la sesión antes de cambiar de modo.');
      return;
    }
    setModo(siguiente);
    setRevision(false);
    setEsperando(null);
    setAviso('');
  }

  async function registrarSerie(sku: string, codigo: string) {
    const res = await fetch('/api/unidades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku, codigo, ubicacion }),
    });
    if (!res.ok && res.status !== 409) throw new Error('No se pudo guardar la serie');
  }

  async function confirmar() {
    if (!lineas.length || desconocido || esperando) return;
    setBusy(true);
    setAviso('');
    try {
      if (modo === 'venta') {
        if (onConfirmarVenta) onConfirmarVenta(lineas);
        else onCerrar();
        return;
      }
      if (modo === 'ingreso') {
        for (const linea of lineas) {
          const sumar = Math.max(0, unidadesContadas(linea) - linea.stockYaIncluye);
          if (sumar > 0) {
            const base = stockEn(linea.producto, ubicacion);
            const qty = base + sumar;
            const next =
              ubicacion === 'Almacén'
                ? { ...linea.producto, stockAlmacen: qty }
                : { ...linea.producto, stock: qty };
            recordar(await persistirProducto(next, 'INGRESO'));
          }
          const sku = linea.producto.sku || linea.producto.barcode;
          for (const serie of linea.series) {
            const ya = unidadesRef.current.some((u) => u.codigo.trim().toLowerCase() === serie.trim().toLowerCase());
            if (!ya && sku) await registrarSerie(sku, serie);
          }
        }
        setLineas([]);
        setAviso('Ingreso confirmado.');
        triggerFeedback('stock_commit');
        return;
      }
      if (modo === 'conteo') {
        for (const linea of lineas) {
          const qty = unidadesContadas(linea);
          const next =
            ubicacion === 'Almacén'
              ? { ...linea.producto, stockAlmacen: qty }
              : { ...linea.producto, stock: qty };
          recordar(await persistirProducto(next, 'CONTEO'));
        }
        setLineas([]);
        setRevision(false);
        setAviso('Conteo aplicado en ' + ubicacion + '.');
        return;
      }
      const destino = otraUbicacion(ubicacion);
      for (const linea of lineas) {
        const sku = linea.producto.sku || linea.producto.barcode;
        if (linea.series.length) {
          for (const serie of linea.series) {
            await crearTransferencia({ origen: ubicacion, destino, sku, codigo: serie, cantidad: 1 });
          }
        } else {
          await crearTransferencia({
            origen: ubicacion,
            destino,
            sku,
            cantidad: unidadesContadas(linea) || 1,
          });
        }
      }
      setLineas([]);
      setAviso(`Traslado listo · ${ubicacion} → ${destino}`);
      triggerFeedback('stock_commit');
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo confirmar');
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
      const escrito = String(stockInicial).trim().replace(',', '.');
      const leido = Number(escrito);
      const qty = escrito === '' || !Number.isFinite(leido) ? 1 : Math.max(0, leido);
      const producto = await crearConCodigo(desconocido, nombre, Number(precio || 0), ubicacion, qty);
      recordar(producto);
      if (qty > 0) {
        aceptar(producto, { cantidad: qty, pesoKg: 0, importe: 0 }, producto.nombre, qty);
      } else {
        setDesconocido(null);
        setFormulario(null);
        setAviso(producto.nombre);
      }
      setNombre('');
      setPrecio('');
      setStockInicial('1');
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
      const next = await vincularCodigo(producto, desconocido);
      recordar(next);
      aceptar(next, { cantidad: 1, pesoKg: 0, importe: 0 }, next.nombre);
      setFiltro('');
    } catch {
      setAviso('No se pudo vincular el código');
    } finally {
      setBusy(false);
    }
  }

  const ultima = lineas[lineas.length - 1] || null;
  const anteriores = lineas.slice(0, -1).slice(-3).reverse();
  const total = totalSesion(lineas);
  const subtotal = subtotalSesion(lineas);
  const destino = otraUbicacion(ubicacion);
  const diffs = diferenciasConteo(lineas, ubicacion);
  const candidatos = catalogo
    .filter((p) => {
      const q = filtro.trim().toLowerCase();
      if (!q) return true;
      return `${p.nombre} ${p.sku} ${p.barcode}`.toLowerCase().includes(q);
    })
    .slice(0, 6);
  const textoConfirmar =
    modo === 'venta' ? (onConfirmarVenta ? 'Pasar a caja' : 'Listo') : modo === 'ingreso' ? 'Confirmar ingreso' : modo === 'traslado' ? `Mover a ${destino}` : 'Aplicar conteo';

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white" onPointerDown={() => prepararSonido()}>
      <style>{`@keyframes escaner-linea { 0%,100%{ top: 14% } 50%{ top: 84% } }`}</style>
      <video
        ref={videoRef}
        className="absolute inset-0 h-[100vh] w-[100vw] object-cover"
        style={zoom === 2 && !zoomHw ? { transform: 'scale(2)' } : undefined}
        playsInline
        muted
        autoPlay
      />
      <div className={`pointer-events-none absolute inset-0 transition-colors duration-200 ${golpe ? 'bg-emerald-400/30' : 'bg-transparent'}`} />
      {golpe ? (
        <div className="pointer-events-none absolute inset-x-0 top-[22%] z-10 flex justify-center px-6">
          <p className="max-w-full truncate rounded-2xl bg-emerald-400 px-4 py-2 font-mono text-[18px] font-semibold text-black shadow-lg">
            {golpe}
          </p>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-44">
        <div className="relative h-[34vh] w-[78vw] max-w-[420px]">
          <span className="absolute left-0 top-0 h-8 w-8 border-l-[3px] border-t-[3px] border-white" />
          <span className="absolute right-0 top-0 h-8 w-8 border-r-[3px] border-t-[3px] border-white" />
          <span className="absolute bottom-0 left-0 h-8 w-8 border-b-[3px] border-l-[3px] border-white" />
          <span className="absolute bottom-0 right-0 h-8 w-8 border-b-[3px] border-r-[3px] border-white" />
          <span className="absolute left-4 right-4 h-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ animation: 'escaner-linea 1.6s ease-in-out infinite' }} />
        </div>
      </div>

      <header className="absolute inset-x-0 top-0 bg-black/50 px-3 pb-2 pt-[max(0.6rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCerrar} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[18px]" aria-label="Cerrar">
            ×
          </button>
          <p className="min-w-[2.5rem] text-center text-[15px] font-semibold tabular-nums">{total}</p>
          <div className="flex flex-1 justify-center gap-1">
            {(['Tienda', 'Almacén'] as const).map((lugar) => (
              <button
                key={lugar}
                type="button"
                onClick={() => guardarUbicacion(lugar)}
                className={`h-9 rounded-full px-3 text-[13px] font-medium ${ubicacion === lugar ? 'bg-white text-black' : 'bg-white/10 text-white'}`}
              >
                {lugar}
              </button>
            ))}
          </div>
          <div className="flex shrink-0 rounded-full bg-white/10 p-0.5">
            {([1, 2] as const).map((nivel) => (
              <button
                key={nivel}
                type="button"
                aria-pressed={zoom === nivel}
                onClick={() => setZoom(nivel)}
                className={`h-9 w-9 rounded-full text-[13px] font-semibold ${zoom === nivel ? 'bg-white text-black' : 'text-white'}`}
              >
                {nivel}×
              </button>
            ))}
          </div>
          {torchOk ? (
            <button type="button" onClick={() => void linterna(streamRef.current?.getVideoTracks()[0], !torchOn).then((ok) => ok && setTorchOn((v) => !v))} className={`h-11 rounded-full px-3 text-[13px] font-medium ${torchOn ? 'bg-amber-300 text-black' : 'bg-white/10'}`}>
              Linterna
            </button>
          ) : (
            <span className="w-11" />
          )}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={modo === m.id}
              onClick={() => cambiarModo(m.id)}
              className={`h-10 rounded-xl text-[12px] font-semibold ${modo === m.id ? 'bg-white text-black' : 'bg-white/10 text-white'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {modo === 'traslado' ? (
          <p className="mt-2 text-center text-[12px] text-white/80">
            {ubicacion} → {destino}
          </p>
        ) : null}
      </header>

      {camara === 'denegada' ? (
        <div className="absolute inset-x-6 top-36 rounded-2xl bg-black/70 p-4 text-center backdrop-blur-md">
          <p className="text-[15px] font-medium">Activa la cámara para leer códigos</p>
          <button
            type="button"
            onClick={() => {
              prepararSonido();
              setIntento((n) => n + 1);
            }}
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

      <section className="absolute inset-x-0 bottom-0 max-h-[48vh] overflow-y-auto rounded-t-3xl bg-black/85 px-4 pb-[max(0.8rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-md">
        {aviso ? <p className="mb-2 text-[13px] text-amber-100">{aviso}</p> : null}
        {esperando ? (
          <p className="mb-2 rounded-xl bg-white/10 px-3 py-2 text-[13px]">
            Serie o IMEI de <span className="font-semibold">{esperando.nombre}</span>
          </p>
        ) : null}

        {desconocido ? (
          <div className="mb-3 rounded-2xl bg-white p-4 text-[#1A1A1A]">
            <p className="text-[13px] font-medium text-[#616161]">Código no registrado</p>
            <p className="mt-1 break-all font-mono text-[16px] font-semibold">{desconocido}</p>
            {formulario === 'crear' ? (
              <form
                className="mt-3 space-y-2"
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  void crear();
                }}
              >
                <input
                  ref={nombreRef}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  name="pos-item-label"
                  placeholder="Nombre del producto"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  enterKeyHint="next"
                  className="h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[16px] outline-none"
                />
                <input
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  name="pos-item-price"
                  inputMode="decimal"
                  placeholder="Precio S/"
                  autoComplete="off"
                  enterKeyHint="next"
                  className="h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[16px] outline-none tabular-nums"
                />
                <input
                  value={stockInicial}
                  onChange={(e) => setStockInicial(e.target.value)}
                  name="pos-item-stock"
                  inputMode="decimal"
                  placeholder={`Stock en ${ubicacion}`}
                  autoComplete="off"
                  enterKeyHint="done"
                  className="h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[16px] outline-none tabular-nums"
                />
                <button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-[#1A1A1A] text-[15px] font-semibold text-white disabled:opacity-50">
                  Guardar en {ubicacion}
                </button>
              </form>
            ) : formulario === 'asociar' ? (
              <div className="mt-3">
                <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar producto" className="h-11 w-full rounded-xl border border-[#E3E3E3] px-3 text-[15px] outline-none" />
                <div className="mt-2 max-h-36 space-y-1 overflow-auto">
                  {candidatos.map((p) => (
                    <button key={p.id} type="button" disabled={busy} onClick={() => void asociar(p)} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-[#F1F2F4]">
                      <span className="truncate text-[14px] font-medium">{p.nombre}</span>
                      <span className="ml-3 shrink-0 font-mono text-[12px] text-[#616161]">{p.sku || p.barcode}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                <button type="button" onClick={() => setFormulario('crear')} className="h-11 rounded-xl bg-[#1A1A1A] text-[14px] font-semibold text-white">
                  Crear producto nuevo
                </button>
                <button type="button" onClick={() => setFormulario('asociar')} className="h-11 rounded-xl bg-[#F1F2F4] text-[14px] font-medium">
                  Vincular a producto existente
                </button>
              </div>
            )}
          </div>
        ) : null}

        {revision ? (
          <div className="mb-3 space-y-2">
            {diffs.length === 0 ? <p className="text-[14px] text-white/70">Aún no hay conteo.</p> : null}
            {diffs.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
                <p className="min-w-0 truncate text-[14px] font-medium">{d.nombre}</p>
                <p className="shrink-0 text-right text-[12px] tabular-nums text-white/80">
                  {d.contado} / {d.sistema}
                  <span className={`ml-2 font-semibold ${d.delta === 0 ? 'text-white' : d.delta > 0 ? 'text-emerald-300' : 'text-amber-200'}`}>
                    {d.delta > 0 ? `+${d.delta}` : d.delta}
                  </span>
                </p>
              </div>
            ))}
            <p className="text-[12px] text-white/60">Sobrante en verde, faltante en ámbar. Lo no escaneado no se toca.</p>
          </div>
        ) : ultima ? (
          <div>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-semibold">{ultima.producto.nombre}</p>
                <p className="mt-0.5 text-[12px] text-white/70 tabular-nums">
                  {ultima.series.length ? ultima.series[ultima.series.length - 1] : ultima.pesoKg > 0 ? `${ultima.pesoKg.toFixed(3)} kg` : ultima.importeVariable > 0 ? `S/ ${ultima.importeVariable.toFixed(2)}` : `× ${ultima.cantidad}`}
                  <span className="mx-1 text-white/40">·</span>
                  {ubicacion} {stockEn(ultima.producto, ubicacion)}
                </p>
              </div>
              {esCantidad(ultima) ? (
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" onClick={() => sumarCantidad(-1)} className="h-11 w-11 rounded-full bg-white/10 text-[20px]" aria-label="Quitar uno">−</button>
                  <button type="button" onClick={() => sumarCantidad(1)} className="h-11 rounded-full bg-white px-3 text-[14px] font-semibold text-black">+1</button>
                  <button type="button" onClick={() => sumarCantidad(5)} className="h-11 rounded-full bg-white/15 px-3 text-[13px] font-semibold">+5</button>
                </div>
              ) : (
                <button type="button" onClick={deshacer} className="h-11 shrink-0 rounded-full bg-white/10 px-3 text-[13px] font-medium">Deshacer</button>
              )}
            </div>
            {esCantidad(ultima) ? (
              <form
                className="mt-2 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  guardarCantidad();
                }}
              >
                <input value={editCantidad} onChange={(e) => setEditCantidad(e.target.value)} inputMode="numeric" placeholder="Cantidad" className="h-10 w-24 rounded-xl bg-white px-3 text-[15px] text-black outline-none tabular-nums" />
                <button type="submit" className="h-10 rounded-xl bg-white/10 px-3 text-[13px]">Ajustar</button>
                <button type="button" onClick={deshacer} className="h-10 rounded-xl bg-white/10 px-3 text-[13px]">Deshacer</button>
              </form>
            ) : null}
            {anteriores.length ? (
              <div className="mt-3 space-y-1">
                {anteriores.map((l) => (
                  <p key={l.producto.id} className="flex justify-between gap-3 text-[12px] text-white/70">
                    <span className="truncate">{l.producto.nombre}</span>
                    <span className="tabular-nums">{l.series.length || l.pesoKg || l.cantidad}</span>
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-[14px] text-white/70">{camara === 'live' ? 'Apunta al código. La lectura es continua.' : 'Preparando la cámara…'}</p>
        )}

        <div className="mt-3 flex items-end justify-between gap-3">
          <p className="text-[13px] text-white/75">
            Sesión <span className="font-semibold tabular-nums text-white">{total}</span>
            {modo === 'venta' ? (
              <>
                <span className="mx-1 text-white/40">·</span>
                <span className="font-semibold tabular-nums text-white">S/ {subtotal.toFixed(2)}</span>
              </>
            ) : null}
          </p>
          {modo === 'conteo' && !revision ? (
            <button type="button" onClick={() => setRevision(true)} className="text-[12px] text-white/70 underline-offset-2 hover:underline">
              Ver diferencias
            </button>
          ) : null}
        </div>

        {revision ? (
          <button type="button" onClick={() => setRevision(false)} className="mt-2 h-10 w-full rounded-xl bg-white/10 text-[13px] font-medium">
            Volver al escaneo
          </button>
        ) : null}

        <button type="button" disabled={busy || !lineas.length || Boolean(desconocido) || Boolean(esperando)} onClick={() => void confirmar()} className="feedback-hit mt-3 h-12 w-full rounded-2xl bg-white text-[15px] font-semibold text-black disabled:opacity-40">
          {busy ? 'Aplicando…' : textoConfirmar}
        </button>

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
            <input value={manualCodigo} onChange={(e) => setManualCodigo(e.target.value)} autoFocus placeholder="Código" className="h-11 flex-1 rounded-xl bg-white px-3 font-mono text-[15px] text-black outline-none" />
            <button type="submit" className="h-11 rounded-xl bg-white/15 px-4 text-[14px] font-medium">Buscar</button>
          </form>
        ) : (
          <button type="button" onClick={() => setManual(true)} className="mt-3 text-[12px] text-white/60 underline-offset-2 hover:underline">
            Ingresar código manual
          </button>
        )}
      </section>
    </div>
  );
}
