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
import { BotonLinterna, RuedaZoom } from '@/components/inventario/rueda-zoom';
import {
  abrirCamaraTrasera,
  aplicarZoom,
  enfocarContinuo,
  enfocarEn,
  factorZoomCss,
  leerVideo,
  limitarZoom,
  linterna,
  puedeLinterna,
  rangoZoom,
  ZOOM_BASE,
} from '@/lib/inventario/lector';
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
import { crearTransferencia } from '@/lib/transferencias';
import { feedbackToque, prepararFeedback, triggerFeedback, vibrarToque } from '@/lib/feedback';
import { prepararSonido } from '@/lib/sonido';
import { guardarUbicacion, useUbicacion } from '@/lib/shell/ubicacion';

const COOLDOWN_MS = 450;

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
  const zoomRef = useRef(ZOOM_BASE);
  const zoomHwRef = useRef(false);
  const zoomMaxHwRef = useRef(ZOOM_BASE);
  const hojaRef = useRef<HTMLElement>(null);
  const pellizcoRef = useRef<{ dist: number; zoom: number } | null>(null);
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
  const [costo, setCosto] = useState('');
  const [stockInicial, setStockInicial] = useState('1');
  const [zoom, setZoom] = useState(ZOOM_BASE);
  const [zoomCss, setZoomCss] = useState(1);
  const [hojaAlto, setHojaAlto] = useState(240);
  const [foco, setFoco] = useState<{ x: number; y: number } | null>(null);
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
        const stream = await abrirCamaraTrasera();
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
          parar = await leerVideo(video, (codigo) => encolarRef.current(codigo), () =>
            zoomHwRef.current
              ? Math.max(1, zoomRef.current / Math.max(1, zoomMaxHwRef.current))
              : Math.max(1, zoomRef.current)
          );
        }
        void enfocarContinuo(pista);
        const rango = rangoZoom(pista);
        if (rango) zoomMaxHwRef.current = rango.max;
        void aplicarZoom(pista, zoomRef.current).then((hw) => {
          if (cancelado) return;
          zoomHwRef.current = hw;
          setZoomCss(factorZoomCss(zoomRef.current, hw, zoomMaxHwRef.current));
        });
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
    const id = window.setTimeout(() => {
      void aplicarZoom(pista, zoom).then((hw) => {
        zoomHwRef.current = hw;
        setZoomCss(factorZoomCss(zoom, hw, zoomMaxHwRef.current));
      });
    }, 30);
    return () => window.clearTimeout(id);
  }, [zoom]);

  useEffect(() => {
    const hoja = hojaRef.current;
    if (!hoja) return;
    const medir = () => setHojaAlto(Math.round(hoja.getBoundingClientRect().height));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(hoja);
    return () => ro.disconnect();
  }, []);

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
    triggerFeedback('scan_success');
    setGolpe(codigo);
    window.setTimeout(() => setGolpe((actual) => (actual === codigo ? '' : actual)), 700);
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
      return;
    }
    aceptar(lectura.producto, lectura.aporte, lectura.texto);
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
      if (modo === 'ingreso') {
        prepararFeedback();
        feedbackToque();
      }
      return;
    }
    aceptar(ultima.producto, { cantidad: delta, pesoKg: 0, importe: 0 }, ultima.producto.nombre);
    if (modo === 'ingreso') {
      prepararFeedback();
      feedbackToque();
    }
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
    if (modo === 'ingreso') feedbackToque();
  }

  function fijarZoom(siguiente: number) {
    setZoom(limitarZoom(siguiente));
  }

  function distanciaToques(toques: { [i: number]: { clientX: number; clientY: number } | undefined }) {
    const a = toques[0];
    const b = toques[1];
    if (!a || !b) return 0;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }

  function cambiarModo(siguiente: ModoEscaner) {
    vibrarToque();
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
      const producto = await crearConCodigo(
        desconocido,
        nombre,
        Number(precio || 0),
        ubicacion,
        qty,
        Number(String(costo).replace(',', '.') || 0)
      );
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
      setCosto('');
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
    <div
      className="fixed inset-0 z-[80] bg-[#050505] text-white"
      onPointerDown={() => prepararSonido()}
      onTouchStart={(e) => {
        if (e.touches.length === 2) pellizcoRef.current = { dist: distanciaToques(e.touches), zoom };
      }}
      onTouchMove={(e) => {
        const pellizco = pellizcoRef.current;
        if (!pellizco || e.touches.length !== 2) return;
        const dist = distanciaToques(e.touches);
        if (pellizco.dist < 8) return;
        fijarZoom(pellizco.zoom * (dist / pellizco.dist));
      }}
      onTouchEnd={() => {
        pellizcoRef.current = null;
      }}
    >
      <style>{`
        @keyframes escaner-linea { 0%,100%{ top: 12%; opacity: .35 } 50%{ top: 86%; opacity: 1 } }
        @keyframes escaner-pulso { 0%{ transform: scale(.98); opacity: .2 } 100%{ transform: scale(1); opacity: 1 } }
        @keyframes escaner-foco { 0%{ transform: scale(1.25); opacity: .2 } 100%{ transform: scale(1); opacity: 1 } }
      `}</style>
      <div className="absolute inset-0 overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 h-[100vh] w-[100vw] object-cover"
          style={zoomCss > 1 ? { transform: `scale(${zoomCss})`, transformOrigin: 'center center' } : undefined}
          playsInline
          muted
          autoPlay
        />
      </div>
      <div
        className="absolute inset-0"
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const caja = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - caja.left) / caja.width;
          const y = (e.clientY - caja.top) / caja.height;
          setFoco({ x: e.clientX, y: e.clientY });
          window.setTimeout(() => setFoco(null), 700);
          void enfocarEn(streamRef.current?.getVideoTracks()[0], x, y);
        }}
      />
      {foco ? (
        <span
          className="pointer-events-none absolute z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200"
          style={{ left: foco.x, top: foco.y, animation: 'escaner-foco 180ms ease-out' }}
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(0,0,0,0.55)_78%)]" />
      <div className={`pointer-events-none absolute inset-0 transition-colors duration-200 ${golpe ? 'bg-emerald-400/25' : 'bg-transparent'}`} />
      {golpe ? (
        <div className="pointer-events-none absolute inset-x-0 top-[18%] z-10 flex justify-center px-6" style={{ animation: 'escaner-pulso 180ms ease-out' }}>
          <p className="max-w-full truncate rounded-full border border-emerald-200/40 bg-emerald-400 px-4 py-2 font-mono text-[16px] font-semibold tracking-tight text-black shadow-[0_12px_40px_rgba(16,185,129,0.35)]">
            {golpe}
          </p>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ paddingBottom: hojaAlto + 132 }}>
        <div className={`relative h-[32vh] w-[76vw] max-w-[400px] rounded-[28px] border transition-colors duration-200 ${golpe ? 'border-emerald-300/80' : 'border-white/15'}`}>
          <span className={`absolute -left-px -top-px h-9 w-9 rounded-tl-[28px] border-l-[3px] border-t-[3px] ${golpe ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -right-px -top-px h-9 w-9 rounded-tr-[28px] border-r-[3px] border-t-[3px] ${golpe ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -bottom-px -left-px h-9 w-9 rounded-bl-[28px] border-b-[3px] border-l-[3px] ${golpe ? 'border-emerald-300' : 'border-white'}`} />
          <span className={`absolute -bottom-px -right-px h-9 w-9 rounded-br-[28px] border-b-[3px] border-r-[3px] ${golpe ? 'border-emerald-300' : 'border-white'}`} />
          <span
            className={`absolute left-5 right-5 h-[2px] rounded-full ${golpe ? 'bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.95)]' : 'bg-white shadow-[0_0_16px_rgba(255,255,255,0.85)]'}`}
            style={{ animation: 'escaner-linea 1.45s ease-in-out infinite' }}
          />
          <p className="absolute inset-x-0 -bottom-8 text-center text-[11px] font-medium tracking-[0.16em] text-white/70">
            {camara === 'live' ? 'ALINEA EL CÓDIGO' : camara === 'denegada' ? 'CÁMARA EN PAUSA' : 'PREPARANDO'}
          </p>
        </div>
      </div>

      <header className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 via-black/45 to-transparent px-3 pb-8 pt-[max(0.7rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <button type="button" onClick={onCerrar} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-[20px] backdrop-blur-md" aria-label="Cerrar">
            ×
          </button>
          <p className="min-w-[2.4rem] text-center text-[15px] font-semibold tabular-nums">{total}</p>
          <div className="flex min-w-0 flex-1 justify-center gap-1 rounded-full border border-white/10 bg-black/25 p-1 backdrop-blur-md sm:flex-none">
            {(['Tienda', 'Almacén'] as const).map((lugar) => (
              <button
                key={lugar}
                type="button"
                onClick={() => {
                  if (ubicacion === lugar) return;
                  prepararFeedback();
                  feedbackToque();
                  guardarUbicacion(lugar);
                }}
                className={`h-9 rounded-full px-3 text-[13px] font-medium sm:px-4 ${ubicacion === lugar ? 'bg-white text-black' : 'text-white/80'}`}
              >
                {lugar}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-3 grid max-w-3xl grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-black/30 p-1 backdrop-blur-md">
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={modo === m.id}
              onClick={() => cambiarModo(m.id)}
              className={`h-10 rounded-xl text-[12px] font-semibold tracking-[0.02em] ${modo === m.id ? 'bg-white text-black' : 'text-white/75'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {modo === 'traslado' ? (
          <p className="mt-2 text-center text-[12px] tracking-[0.04em] text-white/80">
            {ubicacion} → {destino}
          </p>
        ) : null}
      </header>

      {camara === 'denegada' ? (
        <div className="absolute inset-x-6 top-40 rounded-[24px] border border-white/10 bg-black/70 p-5 text-center backdrop-blur-xl">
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

      <div
        className="pointer-events-none absolute inset-x-0 z-20 flex items-end justify-center px-4"
        style={{ bottom: hojaAlto + 10 }}
      >
        <div className="pointer-events-auto absolute left-4">
          <BotonLinterna
            activa={torchOn}
            disponible={torchOk}
            onClick={() => {
              if (!torchOk) {
                setAviso('Este teléfono no deja encender la linterna.');
                return;
              }
              void linterna(streamRef.current?.getVideoTracks()[0], !torchOn).then((ok) => ok && setTorchOn((v) => !v));
            }}
          />
        </div>
        <div className="pointer-events-auto">
          <RuedaZoom valor={zoom} onChange={fijarZoom} />
        </div>
      </div>

      <section ref={hojaRef} className="absolute inset-x-0 bottom-0 max-h-[46vh] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-[#0B0B0B]/92 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="mx-auto w-full max-w-3xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
        {aviso ? <p className="mb-2 text-[13px] text-amber-100">{aviso}</p> : null}
        {esperando ? (
          <p className="mb-2 rounded-2xl border border-white/10 bg-white/10 px-3 py-2 text-[13px]">
            Serie o IMEI de <span className="font-semibold">{esperando.nombre}</span>
          </p>
        ) : null}

        {desconocido ? (
          <div className="mb-3 rounded-[22px] bg-white p-4 text-[#1A1A1A] shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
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
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-[#616161]">Precio</span>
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
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-[#616161]">Costo</span>
                    <input
                      value={costo}
                      onChange={(e) => setCosto(e.target.value)}
                      name="pos-item-cost"
                      inputMode="decimal"
                      placeholder="Costo S/"
                      autoComplete="off"
                      enterKeyHint="next"
                      aria-label="Costo del producto"
                      className="h-12 w-full rounded-xl border border-[#E3E3E3] px-3 text-[16px] outline-none tabular-nums"
                    />
                  </label>
                </div>
                {Number(precio) > 0 && costo !== '' ? (
                  <p className="text-[12px] tabular-nums text-[#616161]">
                    Margen S/ {(Number(precio) - Number(String(costo).replace(',', '.') || 0)).toFixed(2)}
                  </p>
                ) : null}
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
                <button type="submit" disabled={busy} className="h-12 w-full rounded-2xl bg-[#1A1A1A] text-[15px] font-semibold text-white disabled:opacity-50">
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
                <button type="button" onClick={() => setFormulario('crear')} className="h-12 rounded-2xl bg-[#1A1A1A] text-[14px] font-semibold text-white">
                  Crear producto nuevo
                </button>
                <button type="button" onClick={() => setFormulario('asociar')} className="h-12 rounded-2xl bg-[#F1F2F4] text-[14px] font-medium">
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
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-white/45">LECTURA CONTINUA</p>
            <p className="mt-1 text-[15px] text-white/80">{camara === 'live' ? 'Apunta al código. El teléfono vibra al leerlo.' : camara === 'denegada' ? 'Activa la cámara o escribe el código.' : 'Preparando la cámara…'}</p>
          </div>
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

        <button type="button" disabled={busy || !lineas.length || Boolean(desconocido) || Boolean(esperando)} onClick={() => void confirmar()} className="feedback-hit mt-3 h-12 w-full rounded-2xl bg-white text-[15px] font-semibold tracking-tight text-black disabled:opacity-40">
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
            <input value={manualCodigo} onChange={(e) => setManualCodigo(e.target.value)} autoFocus placeholder="Código" className="h-12 flex-1 rounded-2xl bg-white px-3 font-mono text-[15px] text-black outline-none" />
            <button type="submit" className="h-12 rounded-2xl bg-white px-4 text-[14px] font-semibold text-black">Buscar</button>
          </form>
        ) : (
          <button type="button" onClick={() => setManual(true)} className="mt-3 w-full text-center text-[12px] font-medium tracking-[0.04em] text-white/55">
            Ingresar código manual
          </button>
        )}
        </div>
      </section>
    </div>
  );
}
