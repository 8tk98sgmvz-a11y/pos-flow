'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { onLive, pingLive } from '@/lib/live';
import { anotarPendiente, quitarPendiente } from '@/lib/optimistic';
import { isolateAsync } from '@/lib/isolate';
import { triggerFeedback } from '@/lib/feedback';
import { runAfterSale } from '@/lib/pos-after-sale';
import {
  calcularLiquidacion,
  cancelarIntento,
  consultarIntento,
  crearIntentoCobro,
  listarPasarelas,
  type IntentoCobro,
  type PasarelaPublica,
} from '@/lib/services/pagos';
import { registrarVenta } from '@/lib/services/venta';
import { metodoPorTecla, teclaEnCampo } from './atajos';
import { toCanal, pideNombre } from './canal';
import {
  agregarUnidad,
  cambiarCantidad,
  costoCarrito,
  descontarEn,
  itemVentaRapida,
  totalCarrito,
  verEnUbicacion,
} from './carrito';
import { guardarUbicacion, useUbicacion } from '@/lib/shell/ubicacion';
import { guardarEspera, leerEspera, type VentaEspera } from './espera';
import { calcularDivision, textoPartes, type FilaDivision } from './partes';
import { efectivoCorto, recibidoDe, vueltoDe } from './efectivo';
import { filtrarProductos } from './filtrar';
import { cargarProductos, guardarProducto, guardarProductosCache, leerProductosCache } from './productos';
import { mismoProducto } from '@/lib/clave-producto';
import { imprimirTicket } from './ticket';
import type { ItemCarrito, ProductoPos, TicketSnap, VentaHoy } from './tipos';
import { anularVenta, listarVentasHoy } from './venta';

export function usePos() {
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fiadoOpen, setFiadoOpen] = useState(false);
  const [rapidaOpen, setRapidaOpen] = useState(false);
  const [rapidaMonto, setRapidaMonto] = useState('');
  const [rapidaNota, setRapidaNota] = useState('');
  const [clienteFiado, setClienteFiado] = useState('');
  const [telFiado, setTelFiado] = useState('');
  const [pagador, setPagador] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [recibido, setRecibido] = useState('');
  const [toast, setToast] = useState('');
  const [pasarela, setPasarela] = useState<PasarelaPublica | null>(null);
  const [link, setLink] = useState<IntentoCobro | null>(null);
  const [generandoLink, setGenerandoLink] = useState(false);
  const linkListo = useRef('');
  const [ventasHoy, setVentasHoy] = useState<VentaHoy[]>([]);
  const [detalle, setDetalle] = useState<VentaHoy | null>(null);

  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [costo, setCosto] = useState('');
  const [stock, setStock] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [imagen, setImagen] = useState('');

  const [productos, setProductos] = useState<ProductoPos[]>([]);
  const ubicacion = useUbicacion();
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [notaVenta, setNotaVenta] = useState('');
  const [espera, setEspera] = useState<VentaEspera[]>([]);
  const [dividido, setDividido] = useState(false);
  const [filasDivision, setFilasDivision] = useState<FilaDivision[]>([{ metodo: 'Efectivo', monto: '' }]);
  const [cierreDivision, setCierreDivision] = useState('Yape');
  const lastTicket = useRef<TicketSnap | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const busy = useRef(false);

  const recargar = async () => {
    const { pendientesCola } = await import('@/lib/cola-red');
    if (pendientesCola()) return;
    const rows = await cargarProductos();
    setProductos((prev) => (rows.length || !prev.length ? rows : prev));
  };

  const recargarVentas = async () => {
    setVentasHoy(await listarVentasHoy());
  };

  useEffect(() => {
    const cache = leerProductosCache();
    if (cache.length) setProductos(cache);
    const cargarPasarela = () => {
      void listarPasarelas().then((filas) => {
        setPasarela(filas.find((p) => p.activo) ?? filas.find((p) => p.proveedor === 'manual') ?? null);
      });
    };
    void recargar();
    void recargarVentas();
    cargarPasarela();
    const vis = () => {
      if (document.visibilityState === 'visible') {
        void recargar();
        void recargarVentas();
      }
    };
    document.addEventListener('visibilitychange', vis);
    const stop = onLive(() => {
      void recargar();
      void recargarVentas();
      cargarPasarela();
    });
    return () => {
      document.removeEventListener('visibilitychange', vis);
      stop();
    };
  }, []);

  useEffect(() => {
    setEspera(leerEspera());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (teclaEnCampo(e.target)) return;
      const metodo = metodoPorTecla(e.key);
      if (!metodo) return;
      e.preventDefault();
      setMetodoPago(metodo);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const cobraConLink =
    metodoPago === 'Tarjeta' &&
    !!pasarela &&
    pasarela.proveedor !== 'manual' &&
    (pasarela.modo === 'sandbox' || pasarela.modo === 'produccion');

  useEffect(() => {
    if (!link || (link.estado !== 'pending' && link.estado !== 'authorized')) return;
    const timer = setInterval(() => {
      void consultarIntento(link.pagoId)
        .then((actual) => {
          setLink((prev) => (prev && prev.pagoId === actual.pagoId ? { ...prev, ...actual, qr: prev.qr } : prev));
        })
        .catch(() => undefined);
    }, 3000);
    return () => clearInterval(timer);
  }, [link]);

  useEffect(() => {
    if (!link || (link.estado !== 'paid' && link.estado !== 'settled')) return;
    if (linkListo.current === link.pagoId) return;
    linkListo.current = link.pagoId;
    const items = carrito;
    const snap: TicketSnap = {
      items: items.map((i) => ({ nombre: i.nombre, quantity: i.quantity, precio: i.precio })),
      total: link.montoBruto,
      canal: 'Tarjeta',
      recibido: link.montoBruto,
      vuelto: 0,
    };
    lastTicket.current = snap;
    setCarrito([]);
    setRecibido('');
    triggerFeedback('sale_paid');
    setToast(`Pagado S/ ${link.montoBruto.toFixed(2)} · neto S/ ${link.montoNeto.toFixed(2)}`);
    void recargar();
    void recargarVentas();
    pingLive();
  }, [link, carrito]);

  const total = totalCarrito(carrito);
  const division = useMemo(
    () =>
      calcularDivision({
        activo: dividido,
        filas: filasDivision,
        cierre: cierreDivision,
        total,
        tarjetaConLink:
          !!pasarela &&
          pasarela.proveedor !== 'manual' &&
          (pasarela.modo === 'sandbox' || pasarela.modo === 'produccion'),
      }),
    [dividido, filasDivision, cierreDivision, total, pasarela]
  );
  const desglose = useMemo(() => {
    if (metodoPago !== 'Tarjeta' || !pasarela) return null;
    return { nombre: pasarela.nombre, modo: pasarela.modo, ...calcularLiquidacion(total, pasarela.comisionPct) };
  }, [metodoPago, pasarela, total]);
  const costoTotal = costoCarrito(carrito);
  const rec = dividido
    ? division.efectivo > 0
      ? recibidoDe('Efectivo', recibido, division.efectivo)
      : 0
    : recibidoDe(metodoPago, recibido, total);
  const vuelto = dividido ? (division.efectivo > 0 ? rec - division.efectivo : 0) : vueltoDe(rec, total);
  const corto = dividido
    ? division.efectivo > 0 && efectivoCorto('Efectivo', division.efectivo, rec)
    : efectivoCorto(metodoPago, total, rec);
  const productosVisibles = useMemo(
    () => productos.map((p) => verEnUbicacion(p, ubicacion)),
    [productos, ubicacion]
  );
  const guardandoProducto = useRef(false);
  const productosFiltrados = filtrarProductos(productosVisibles, searchTerm);

  const addToCart = (prod: ProductoPos) => {
    setCarrito((prev) => {
      const next = agregarUnidad(prev, prod);
      if (next.aviso) setToast(next.aviso);
      return next.carrito;
    });
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const sumarEscaneo = (prod: ProductoPos, delta: number) => {
    if (!delta) return;
    setCarrito((prev) => {
      const found = prev.find((i) => i.id === prod.id);
      const tope = Number(prod.stock || 0);
      if (!found) {
        if (delta <= 0) return prev;
        if (tope + 1e-9 < delta) {
          setToast('Sin stock');
          return prev;
        }
        return [...prev, { ...prod, quantity: delta }];
      }
      const nextQty = found.quantity + delta;
      if (nextQty <= 0.0001) return prev.filter((i) => i.id !== prod.id);
      if (tope + 1e-9 < nextQty) {
        setToast('No hay más stock');
        return prev;
      }
      const total = found.precio * found.quantity + prod.precio * delta;
      const precio = nextQty > 0 ? total / nextQty : found.precio;
      return prev.map((i) => (i.id === prod.id ? { ...i, quantity: nextQty, precio } : i));
    });
  };

  const venderId = useCallback(
    (id: string) => {
      const prod = productos.find((p) => p.id === id);
      if (!prod) return false;
      addToCart(verEnUbicacion(prod, ubicacion));
      return true;
    },
    // addToCart solo escribe estado y se recrea en cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [productos, ubicacion]
  );

  const masCantidad = (id: string) => {
    const prod = productosVisibles.find((p) => p.id === id);
    const max = id.startsWith('rapida-') ? undefined : Number(prod?.stock || 0);
    setCarrito((prev) => {
      const next = cambiarCantidad(prev, id, 1, max);
      if (next.aviso) setToast(next.aviso);
      return next.carrito;
    });
  };

  const menosCantidad = (id: string) => {
    setCarrito((prev) => cambiarCantidad(prev, id, -1).carrito);
  };

  const agregarVentaRapida = () => {
    const monto = Number(rapidaMonto);
    if (!(monto > 0)) {
      setToast('Monto inválido');
      return;
    }
    setCarrito((prev) => [...prev, itemVentaRapida(monto, rapidaNota)]);
    setRapidaMonto('');
    setRapidaNota('');
    setRapidaOpen(false);
    setToast('Venta rápida agregada');
  };

  const reponerUno = async (prod: ProductoPos) => {
    const base = verEnUbicacion(prod, ubicacion);
    const updated =
      ubicacion === 'Almacén'
        ? verEnUbicacion({ ...base, stockAlmacen: Number(base.stockAlmacen || 0) + 1 }, ubicacion)
        : verEnUbicacion({ ...base, stockTienda: Number(base.stockTienda ?? base.stock ?? 0) + 1 }, ubicacion);
    setProductos(productos.map((p) => (p.id === prod.id ? updated : p)));
    try {
      await guardarProducto(updated, { ajuste: true });
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'No se pudo reponer');
      void recargar();
      return;
    }
    setToast(`+1 ${prod.nombre} · ${updated.stock} en ${ubicacion}`);
  };

  const handleSearchEnter = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const q = searchTerm.trim();
    if (!q) return;
    const hit = productosFiltrados[0];
    if (hit) {
      addToCart(hit);
      setSearchTerm('');
      return;
    }
    const porCodigo = await isolateAsync(null, async () => {
      const { buscarPorCodigo } = await import('@/lib/imei');
      return buscarPorCodigo(q);
    });
    if (porCodigo && porCodigo.estado === 'EN_TIENDA') {
      const prod = productos.find(
        (p) => String(p.sku || '').trim().toLowerCase() === String(porCodigo.sku || '').trim().toLowerCase()
      );
      if (prod) {
        addToCart(prod);
        setSearchTerm('');
      }
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImagen(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleGuardarProducto = async () => {
    if (!nombre.trim() || !precio) {
      setToast('Nombre y precio son obligatorios');
      return;
    }
    if (guardandoProducto.current) return;
    guardandoProducto.current = true;
    const qty = Number(stock || 0);
    const existente = productos.find((p) =>
      mismoProducto(p, { nombre: nombre.trim(), sku: sku.trim() })
    );
    const stockTienda =
      ubicacion === 'Almacén' ? Number(existente?.stockTienda ?? existente?.stock ?? 0) : qty;
    const stockAlmacen = ubicacion === 'Almacén' ? qty : Number(existente?.stockAlmacen || 0);
    const row: ProductoPos = {
      id: existente?.id || `${Date.now()}`,
      nombre: nombre.trim(),
      precio: Number(precio || 0),
      costo: Number(costo || 0),
      stock: ubicacion === 'Almacén' ? stockAlmacen : stockTienda,
      stockTienda,
      stockAlmacen,
      sku: sku.trim() || existente?.sku || barcode.trim(),
      barcode: barcode.trim() || existente?.barcode || sku.trim(),
      imagen: imagen || existente?.imagen || '',
    };
    try {
      const id = await guardarProducto(row, { ajuste: true, ubicacion });
      const guardado = { ...row, id };
      setProductos((prev) => {
        const sinDup = prev.filter((p) => p.id !== guardado.id && !mismoProducto(p, guardado));
        return [guardado, ...sinDup];
      });
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'No se pudo guardar');
      return;
    } finally {
      guardandoProducto.current = false;
    }
    setIsModalOpen(false);
    setNombre('');
    setPrecio('');
    setCosto('');
    setStock('');
    setSku('');
    setBarcode('');
    setImagen('');
    setToast(existente ? 'Stock actualizado' : 'Producto guardado');
    pingLive();
  };

  const cerrarLink = async () => {
    if (!link) return;
    const actual = link;
    setLink(null);
    if (actual.estado === 'pending' || actual.estado === 'authorized') {
      try {
        await cancelarIntento(actual.pagoId);
      } catch (e) {
        setLink(actual);
        setToast(e instanceof Error ? e.message : 'No se pudo cancelar');
      }
    }
  };

  const cobrar = async () => {
    if (busy.current || carrito.length === 0) {
      if (carrito.length === 0) setToast('Carrito vacío');
      return;
    }
    if (dividido) {
      if (division.error) {
        setToast(division.error);
        return;
      }
      if (division.efectivo > 0 && rec + 0.001 < division.efectivo) {
        setToast(`En efectivo faltan S/ ${(division.efectivo - rec).toFixed(2)}`);
        return;
      }
      if (division.partes.some((p) => p.canal !== 'EFECTIVO') && !pagador.trim()) {
        setToast('Escribe el nombre completo');
        return;
      }
    } else if (cobraConLink) {
      if (carrito.some((i) => String(i.id).startsWith('rapida-'))) {
        setToast('El link cobra productos del catálogo');
        return;
      }
      busy.current = true;
      setGenerandoLink(true);
      try {
        const intento = await crearIntentoCobro({
          ubicacion,
          items: carrito.map((i) => ({ productoId: i.id, quantity: i.quantity })),
        });
        setLink(intento);
      } catch (e) {
        setToast(e instanceof Error ? e.message : 'No se pudo crear el link');
      } finally {
        busy.current = false;
        setGenerandoLink(false);
      }
      return;
    }
    if (!dividido && metodoPago === 'Efectivo' && rec + 0.001 < total) {
      setToast(`En efectivo faltan S/ ${(total - rec).toFixed(2)}`);
      return;
    }
    if (!dividido && pideNombre(metodoPago) && !pagador.trim()) {
      setToast('Escribe el nombre completo');
      return;
    }

    const items = carrito;
    const partes = dividido ? division.partes : undefined;
    const canal = dividido ? 'MIXTO' : toCanal(metodoPago);
    const cliente =
      (dividido ? division.partes.some((p) => p.canal !== 'EFECTIVO') : pideNombre(metodoPago)) && pagador.trim()
        ? pagador.trim()
        : '';
    const snap: TicketSnap = {
      items: items.map((i) => ({ nombre: i.nombre, quantity: i.quantity, precio: i.precio })),
      total,
      canal: dividido ? textoPartes(division.partes) : metodoPago,
      recibido: dividido ? (division.efectivo > 0 ? rec : 0) : rec,
      vuelto: vuelto > 0 ? vuelto : 0,
    };
    lastTicket.current = snap;
    const descripcion = items.map((i) => `${i.nombre} x${i.quantity}`).join(', ');
    const ventaId = `v-${Date.now()}`;
    const createdAt = new Date().toISOString();

    busy.current = true;
    setCarrito([]);
    setRecibido('');
    setPagador('');
    setNotaVenta('');
    setDividido(false);
    setProductos((prev) => {
      const next = descontarEn(prev, items, ubicacion);
      guardarProductosCache(next);
      return next;
    });
    anotarPendiente({
      id: ventaId,
      createdAt,
      montoTotal: total,
      canal,
      descripcion,
      cliente,
      partes: partes ? JSON.stringify(partes) : undefined,
    });
    triggerFeedback('sale_paid');
    setToast(`Cobrado S/ ${total.toFixed(2)}`);

    try {
      const venta = await registrarVenta({
        id: ventaId,
        createdAt,
        canal,
        descripcion,
        items,
        montoTotal: total,
        costoTotal,
        cliente,
        ubicacion,
        partes,
      });
      if (venta?.enCola) {
        setToast('Venta guardada en el equipo. Se enviará cuando mejore el internet.');
      } else {
        quitarPendiente(ventaId);
        if (venta?.pago) {
          setToast(`Cobrado S/ ${Number(venta.pago.montoBruto).toFixed(2)} · neto S/ ${Number(venta.pago.montoNeto).toFixed(2)}`);
        }
      }
      runAfterSale(items.filter((i) => !String(i.id).startsWith('rapida-')));
      void recargarVentas();
      pingLive();
    } catch (e) {
      console.error(e);
      quitarPendiente(ventaId);
      setCarrito(items);
      void recargar();
      setToast(e instanceof Error ? e.message : 'Error al guardar la venta');
    } finally {
      busy.current = false;
      setSearchTerm('');
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  };

  const anular = async (id: string) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await anularVenta(id);
      setToast('Venta anulada');
      setDetalle(null);
      void recargar();
      void recargarVentas();
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'No se pudo anular');
    } finally {
      busy.current = false;
    }
  };

  const grabarFiado = async () => {
    if (busy.current || carrito.length === 0) return;
    if (!clienteFiado.trim()) {
      setToast('Escribe el cliente');
      return;
    }

    const items = carrito;
    const cliente = clienteFiado;
    const tel = telFiado;
    const descripcion = items.map((i) => `${i.nombre} x${i.quantity}`).join(', ');
    const ventaId = `v-${Date.now()}`;
    const createdAt = new Date().toISOString();

    busy.current = true;
    setCarrito([]);
    setFiadoOpen(false);
    setClienteFiado('');
    setTelFiado('');
    setProductos((prev) => {
      const next = descontarEn(prev, items, ubicacion);
      guardarProductosCache(next);
      return next;
    });
    anotarPendiente({
      id: ventaId,
      createdAt,
      montoTotal: total,
      canal: 'FIADO',
      descripcion: `FIADO ${cliente}`,
    });
    triggerFeedback('sale_credit');
    setToast('Fiado registrado · no entra a caja');

    try {
      const venta = await registrarVenta({
        id: ventaId,
        createdAt,
        canal: 'FIADO',
        descripcion: `FIADO ${cliente} · ${items.map((i) => i.nombre).join(', ')}`,
        items,
        montoTotal: total,
        costoTotal,
        cliente,
        fiado: { cliente, telefono: tel },
        ubicacion,
      });
      if (venta?.enCola) setToast('Fiado guardado en el equipo. Se enviará cuando mejore el internet.');
      else quitarPendiente(ventaId);
      runAfterSale(items);
      void recargarVentas();
      pingLive();
    } catch (e) {
      quitarPendiente(ventaId);
      setCarrito(items);
      void recargar();
      setToast(e instanceof Error ? e.message : 'Error al guardar el fiado');
    } finally {
      busy.current = false;
      setSearchTerm('');
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  };

  const publicarEspera = (rows: VentaEspera[]) => {
    const next = rows.slice(0, 20);
    guardarEspera(next);
    setEspera(next);
  };

  const pausar = () => {
    if (!carrito.length) {
      setToast('No hay venta para pausar');
      return;
    }
    publicarEspera([
      {
        id: `e-${Date.now()}`,
        at: new Date().toISOString(),
        ubicacion,
        nota: notaVenta.trim(),
        items: carrito,
      },
      ...espera,
    ]);
    setCarrito([]);
    setRecibido('');
    setNotaVenta('');
    setToast('Venta en espera');
  };

  const retomar = (id: string) => {
    const row = espera.find((e) => e.id === id);
    if (!row) return;
    let next = espera.filter((e) => e.id !== id);
    if (carrito.length) {
      next = [
        {
          id: `e-${Date.now()}`,
          at: new Date().toISOString(),
          ubicacion,
          nota: notaVenta.trim(),
          items: carrito,
        },
        ...next,
      ];
    }
    publicarEspera(next);
    setCarrito(row.items);
    setNotaVenta(row.nota);
    if ((row.ubicacion === 'Tienda' || row.ubicacion === 'Almacén') && row.ubicacion !== ubicacion) {
      guardarUbicacion(row.ubicacion);
    }
    setToast(row.nota ? `Retomada · ${row.nota}` : 'Venta retomada');
  };

  const quitarEspera = (id: string) => publicarEspera(espera.filter((e) => e.id !== id));

  const alternarDividido = () => {
    if (!dividido) {
      setFilasDivision([{ metodo: 'Efectivo', monto: total > 0 ? total.toFixed(2) : '' }]);
      setCierreDivision(metodoPago === 'Efectivo' ? 'Yape' : metodoPago);
    }
    setDividido((v) => !v);
  };

  return {
    toast,
    catalogo: productos,
    searchRef,
    searchTerm,
    setSearchTerm,
    ubicacion,
    productosFiltrados,
    addToCart,
    sumarEscaneo,
    venderId,
    masCantidad,
    menosCantidad,
    reponerUno,
    handleSearchEnter,
    carrito,
    total,
    metodoPago,
    setMetodoPago,
    setFiadoOpen,
    recibido,
    setRecibido,
    corto,
    rec,
    vuelto,
    cobrar,
    textoCobrar: generandoLink
      ? 'Generando link…'
      : dividido && division.error
        ? 'Cuadra el pago'
        : dividido
          ? 'Cobrar dividido'
          : cobraConLink
            ? 'Cobrar con link / QR'
            : 'Cobrar',
    bloqueado: dividido && !!division.error,
    dividido,
    division,
    filasDivision,
    setFilaDivision: (i: number, patch: Partial<FilaDivision>) =>
      setFilasDivision((prev) => prev.map((fila, idx) => (idx === i ? { ...fila, ...patch } : fila))),
    agregarFilaDivision: () =>
      setFilasDivision((prev) => (prev.length >= 2 ? prev : [...prev, { metodo: 'Plin', monto: '' }])),
    quitarFilaDivision: (i: number) =>
      setFilasDivision((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i))),
    cierreDivision,
    setCierreDivision,
    alternarDividido,
    comisionTarjeta:
      division.tarjeta > 0 && pasarela
        ? { nombre: pasarela.nombre, ...calcularLiquidacion(division.tarjeta, pasarela.comisionPct) }
        : null,
    notaVenta,
    setNotaVenta,
    espera,
    pausar,
    retomar,
    quitarEspera,
    avisar: setToast,
    cobraConLink,
    link,
    cerrarLink,
    desglose,
    showReprint: !!lastTicket.current,
    reprint: () => lastTicket.current && imprimirTicket(lastTicket.current),
    isModalOpen,
    setIsModalOpen,
    nombre,
    setNombre,
    precio,
    setPrecio,
    costo,
    setCosto,
    stock,
    setStock,
    sku,
    setSku,
    barcode,
    setBarcode,
    aplicarCodigoProducto: (codigo: string) => {
      const limpio = codigo.trim();
      if (!limpio) return;
      const hallado = productos.find((p) => {
        const skuP = String(p.sku || '').trim().toLowerCase();
        const barP = String(p.barcode || '').trim().toLowerCase();
        return skuP === limpio.toLowerCase() || barP === limpio.toLowerCase();
      });
      if (hallado) {
        setNombre(hallado.nombre);
        setPrecio(String(hallado.precio || ''));
        setCosto(hallado.costo ? String(hallado.costo) : '');
        setSku(hallado.sku || limpio);
        setBarcode(hallado.barcode || limpio);
        setToast('Producto encontrado. Revisa costo y stock.');
        return;
      }
      setSku(limpio);
      setBarcode(limpio);
      setToast('Código listo. Completa nombre, precio y costo.');
    },
    handleImageChange,
    handleGuardarProducto,
    fiadoOpen,
    clienteFiado,
    setClienteFiado,
    telFiado,
    setTelFiado,
    pagador,
    setPagador,
    grabarFiado,
    rapidaOpen,
    setRapidaOpen,
    rapidaMonto,
    setRapidaMonto,
    rapidaNota,
    setRapidaNota,
    agregarVentaRapida,
    ventasHoy,
    anular,
    detalle,
    setDetalle,
  };
}
