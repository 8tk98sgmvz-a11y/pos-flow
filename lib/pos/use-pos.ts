'use client';

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { registrarFiado } from '@/lib/cxc';
import { onLive, pingLive } from '@/lib/live';
import { anotarPendiente, quitarPendiente } from '@/lib/optimistic';
import { sonarCobro } from '@/lib/sonido';
import { isolateAsync } from '@/lib/isolate';
import { runAfterSale } from '@/lib/pos-after-sale';
import { metodoPorTecla, teclaEnCampo } from './atajos';
import { toCanal, pideNombre } from './canal';
import {
  agregarUnidad,
  bajarStock,
  cambiarCantidad,
  costoCarrito,
  itemVentaRapida,
  totalCarrito,
} from './carrito';
import { efectivoCorto, recibidoDe, vueltoDe } from './efectivo';
import { filtrarProductos } from './filtrar';
import { cargarProductos, guardarProducto } from './productos';
import { imprimirTicket } from './ticket';
import type { ItemCarrito, ProductoPos, TicketSnap, VentaHoy } from './tipos';
import { anularVenta, listarVentasHoy, postVenta } from './venta';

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
  const [ventasHoy, setVentasHoy] = useState<VentaHoy[]>([]);
  const [detalle, setDetalle] = useState<VentaHoy | null>(null);

  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [costo, setCosto] = useState('');
  const [stock, setStock] = useState('');
  const [sku, setSku] = useState('');
  const [imagen, setImagen] = useState('');

  const [productos, setProductos] = useState<ProductoPos[]>([]);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const lastTicket = useRef<TicketSnap | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const busy = useRef(false);

  const recargar = async () => {
    setProductos(await cargarProductos());
  };

  const recargarVentas = async () => {
    setVentasHoy(await listarVentasHoy());
  };

  useEffect(() => {
    void recargar();
    void recargarVentas();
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
    });
    return () => {
      document.removeEventListener('visibilitychange', vis);
      stop();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 1200);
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

  const total = totalCarrito(carrito);
  const costoTotal = costoCarrito(carrito);
  const rec = recibidoDe(metodoPago, recibido, total);
  const vuelto = vueltoDe(rec, total);
  const corto = efectivoCorto(metodoPago, total, rec);
  const productosFiltrados = filtrarProductos(productos, searchTerm);

  const addToCart = (prod: ProductoPos) => {
    setCarrito((prev) => {
      const next = agregarUnidad(prev, prod);
      if (next.aviso) setToast(next.aviso);
      return next.carrito;
    });
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const masCantidad = (id: string) => {
    const prod = productos.find((p) => p.id === id);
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
    const updated = { ...prod, stock: Number(prod.stock || 0) + 1 };
    setProductos(productos.map((p) => (p.id === prod.id ? updated : p)));
    await guardarProducto(updated);
    setToast(`+1 ${prod.nombre} · stock ${updated.stock}`);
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
    const row: ProductoPos = {
      id: `${Date.now()}`,
      nombre: nombre.trim(),
      precio: Number(precio || 0),
      costo: Number(costo || 0),
      stock: Number(stock || 0),
      sku: sku.trim(),
      imagen,
    };
    setProductos([row, ...productos]);
    setIsModalOpen(false);
    setNombre('');
    setPrecio('');
    setCosto('');
    setStock('');
    setSku('');
    setImagen('');
    setToast('Producto guardado');
    void guardarProducto(row).then(() => pingLive());
  };

  const cobrar = async () => {
    if (busy.current || carrito.length === 0) {
      if (carrito.length === 0) setToast('Carrito vacío');
      return;
    }
    if (metodoPago === 'Efectivo' && rec + 0.001 < total) {
      setToast(`En efectivo faltan S/ ${(total - rec).toFixed(2)}`);
      return;
    }
    if (pideNombre(metodoPago) && !pagador.trim()) {
      setToast('Escribe el nombre completo');
      return;
    }

    const items = carrito;
    const snap: TicketSnap = {
      items: items.map((i) => ({ nombre: i.nombre, quantity: i.quantity, precio: i.precio })),
      total,
      canal: metodoPago,
      recibido: rec,
      vuelto: vuelto > 0 ? vuelto : 0,
    };
    lastTicket.current = snap;
    const descripcion = items.map((i) => `${i.nombre} x${i.quantity}`).join(', ');
    const ventaId = `v-${Date.now()}`;
    const createdAt = new Date().toISOString();
    const canal = toCanal(metodoPago);
    const cliente = pideNombre(metodoPago) ? pagador.trim() : '';

    busy.current = true;
    setCarrito([]);
    setRecibido('');
    setPagador('');
    setProductos((prev) => bajarStock(prev, items));
    anotarPendiente({ id: ventaId, createdAt, montoTotal: total, canal, descripcion, cliente });
    sonarCobro();
    setToast(`Cobrado S/ ${total.toFixed(2)}`);

    try {
      await postVenta(ventaId, createdAt, canal, descripcion, items, total, costoTotal, cliente);
      quitarPendiente(ventaId);
      runAfterSale(items.filter((i) => !String(i.id).startsWith('rapida-')));
      void recargarVentas();
      pingLive();
    } catch (e) {
      console.error(e);
      quitarPendiente(ventaId);
      setCarrito(items);
      void recargar();
      setToast('Error al guardar la venta');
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
    } catch {
      setToast('No se pudo anular');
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
    setProductos((prev) => bajarStock(prev, items));
    anotarPendiente({
      id: ventaId,
      createdAt,
      montoTotal: total,
      canal: 'FIADO',
      descripcion: `FIADO ${cliente}`,
    });
    setToast('Fiado registrado · no entra a caja');

    let ventaOk = false;
    try {
      await postVenta(
        ventaId,
        createdAt,
        'FIADO',
        `FIADO ${cliente} · ${items.map((i) => i.nombre).join(', ')}`,
        items,
        total,
        costoTotal
      );
      ventaOk = true;
      await registrarFiado({
        cliente,
        descripcion,
        monto: total,
        ventaId,
        telefono: tel,
      });
      quitarPendiente(ventaId);
      runAfterSale(items);
      void recargarVentas();
      pingLive();
    } catch {
      quitarPendiente(ventaId);
      if (!ventaOk) {
        setCarrito(items);
        void recargar();
        setToast('Error al guardar el fiado');
      } else {
        setToast('La venta quedó fiada, pero la deuda no se anotó');
      }
    } finally {
      busy.current = false;
      setSearchTerm('');
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  };

  return {
    toast,
    searchRef,
    searchTerm,
    setSearchTerm,
    productosFiltrados,
    addToCart,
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
