'use client';

import { useEffect, useRef, useState } from 'react';
import { EscanerPantalla } from '@/components/inventario/escaner-pantalla';
import { VENTA_ESCANER_KEY } from '@/components/inventario/escanear-inventario-screen';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PosCart } from '@/components/pos/pos-cart';
import { PosConsulta } from '@/components/pos/pos-consulta';
import { PosDevolucion } from '@/components/pos/pos-devolucion';
import { PosEspera } from '@/components/pos/pos-espera';
import { PosCatalog } from '@/components/pos/pos-catalog';
import { PosFiadoModal } from '@/components/pos/pos-fiado-modal';
import { PosLinkModal } from '@/components/pos/pos-link-modal';
import { PosModal } from '@/components/pos/pos-modal';
import { PosProductModal } from '@/components/pos/pos-product-modal';
import { PosShell } from '@/components/pos/pos-shell';
import { PosWorkspace } from '@/components/pos/pos-workspace';
import { ClaveSupervisor } from '@/components/supervisor/clave-supervisor';
import { Button } from '@/components/ui';
import { prepararFeedback } from '@/lib/feedback';
import { usePos } from '@/lib/pos/use-pos';
import { leerClaveSupervisor, supervisorActiva } from '@/lib/supervisor';

export function PosScreen() {
  const pos = usePos();
  const [escaner, setEscaner] = useState(false);
  const [consulta, setConsulta] = useState(false);
  const [devolucion, setDevolucion] = useState(false);
  const [ticketDevolucion, setTicketDevolucion] = useState('');
  const [trasClave, setTrasClave] = useState<(() => void) | null>(null);

  async function conClave(accion: () => void) {
    if ((await supervisorActiva()) && !leerClaveSupervisor()) {
      setTrasClave(() => accion);
      return;
    }
    accion();
  }
  const vendido = useRef('');
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (search.get('rapida') !== '1') return;
    pos.setRapidaOpen(true);
    router.replace(pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- abrir una sola vez al llegar con ?rapida=1
  }, [search]);

  useEffect(() => {
    const id = search.get('vender');
    if (!id || vendido.current === id) return;
    if (!pos.venderId(id)) return;
    vendido.current = id;
    router.replace(pathname, { scroll: false });
  }, [search, pathname, router, pos.venderId]);

  useEffect(() => {
    const raw = sessionStorage.getItem(VENTA_ESCANER_KEY);
    if (!raw) return;
    sessionStorage.removeItem(VENTA_ESCANER_KEY);
    try {
      const filas = JSON.parse(raw) as {
        id: string;
        nombre: string;
        precio: number;
        costo: number;
        stock: number;
        stockAlmacen: number;
        sku: string;
        barcode?: string;
        imagen: string;
        cantidad: number;
      }[];
      for (const fila of filas) {
        const enAlmacen = pos.ubicacion === 'Almacén';
        pos.sumarEscaneo(
          {
            id: fila.id,
            nombre: fila.nombre,
            precio: fila.precio,
            costo: fila.costo,
            stock: enAlmacen ? fila.stockAlmacen : fila.stock,
            stockTienda: fila.stock,
            stockAlmacen: fila.stockAlmacen,
            sku: fila.sku,
            barcode: fila.barcode,
            imagen: fila.imagen,
          },
          fila.cantidad
        );
      }
    } catch {
      /* la sesión de escaneo no era válida */
    }
  }, [pos]);

  return (
    <PosShell
      toast={pos.toast}
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="h-9 shrink-0 whitespace-nowrap px-3 text-xs"
            onClick={() => {
              prepararFeedback();
              setEscaner(true);
            }}
          >
            Escanear
          </Button>
          <Button
            variant="secondary"
            className="inline-flex h-9 shrink-0 flex-col items-center justify-center whitespace-nowrap px-3 text-xs leading-none"
            onClick={() => pos.setIsModalOpen(true)}
          >
            <span>+ Producto</span>
            <span className="mt-0.5 text-[10px] font-medium text-[#616161]">{pos.ubicacion}</span>
          </Button>
        </div>
      }
    >
      <PosWorkspace>
        <PosCatalog
          lugar={pos.ubicacion}
          searchRef={pos.searchRef}
          searchTerm={pos.searchTerm}
          onSearchChange={pos.setSearchTerm}
          onSearchKeyDown={(e) => {
            if (e.key === 'Enter' && !pos.searchTerm.trim()) {
              if (pos.carrito.length) void pos.cobrar();
              return;
            }
            void pos.handleSearchEnter(e);
          }}
          productos={pos.productosFiltrados}
          onAdd={pos.addToCart}
          onRestock={(p) => void conClave(() => void pos.reponerUno(p))}
        />
        <PosCart
          herramientas={
            <PosEspera
              nota={pos.notaVenta}
              onNota={pos.setNotaVenta}
              espera={pos.espera}
              puedePausar={pos.carrito.length > 0}
              onPausar={pos.pausar}
              onRetomar={pos.retomar}
              onQuitar={pos.quitarEspera}
              onPrecio={() => setConsulta(true)}
              onDevolver={() => {
                setTicketDevolucion('');
                setDevolucion(true);
              }}
            />
          }
          lugar={pos.ubicacion}
          carrito={pos.carrito}
          onMas={pos.masCantidad}
          onMenos={pos.menosCantidad}
          total={pos.total}
          metodoPago={pos.metodoPago}
          onMetodoPago={pos.setMetodoPago}
          onFiado={() => pos.setFiadoOpen(true)}
          recibido={pos.recibido}
          onRecibido={pos.setRecibido}
          efectivoCorto={pos.corto}
          rec={pos.rec}
          vuelto={pos.vuelto}
          onCobrar={pos.cobrar}
          textoCobrar={pos.textoCobrar}
          desglose={pos.desglose}
          pagador={pos.pagador}
          onPagador={pos.setPagador}
          pidePagador={
            pos.dividido
              ? pos.division.partes.some((p) => p.canal !== 'EFECTIVO')
              : (pos.metodoPago === 'Yape' ||
                  pos.metodoPago === 'Plin' ||
                  pos.metodoPago === 'Tarjeta' ||
                  pos.metodoPago === 'Transferencia' ||
                  pos.metodoPago === 'CCI') &&
                !pos.cobraConLink
          }
          showReprint={pos.showReprint}
          onReprint={pos.reprint}
          bloqueado={pos.bloqueado}
          divisionUi={{
            activo: pos.dividido,
            filas: pos.filasDivision,
            cierre: pos.cierreDivision,
            resto: pos.division.resto,
            efectivo: pos.division.efectivo,
            error: pos.division.error,
            comision: pos.comisionTarjeta,
            onToggle: pos.alternarDividido,
            onFila: pos.setFilaDivision,
            onAgregar: pos.agregarFilaDivision,
            onQuitar: pos.quitarFilaDivision,
            onCierre: pos.setCierreDivision,
          }}
          rapidaOpen={pos.rapidaOpen}
          onAbrirRapida={() => pos.setRapidaOpen(true)}
          onCerrarRapida={() => pos.setRapidaOpen(false)}
          rapidaMonto={pos.rapidaMonto}
          rapidaNota={pos.rapidaNota}
          onRapidaMonto={pos.setRapidaMonto}
          onRapidaNota={pos.setRapidaNota}
          onAgregarRapida={pos.agregarVentaRapida}
          ventasHoy={pos.ventasHoy}
          onAnular={(id) => void conClave(() => void pos.anular(id))}
          onDetalle={pos.setDetalle}
        />
      </PosWorkspace>

      {pos.isModalOpen && (
        <PosProductModal
          ubicacion={pos.ubicacion}
          nombre={pos.nombre}
          precio={pos.precio}
          costo={pos.costo}
          stock={pos.stock}
          sku={pos.sku}
          barcode={pos.barcode}
          onNombre={pos.setNombre}
          onPrecio={pos.setPrecio}
          onCosto={pos.setCosto}
          onStock={pos.setStock}
          onSku={pos.setSku}
          onCodigo={pos.aplicarCodigoProducto}
          onImageChange={pos.handleImageChange}
          onCancel={() => {
            pos.setIsModalOpen(false);
            pos.setBarcode('');
          }}
          onSave={() => void conClave(() => void pos.handleGuardarProducto())}
        />
      )}

      {pos.link ? <PosLinkModal link={pos.link} onCerrar={() => void pos.cerrarLink()} /> : null}

      {pos.fiadoOpen && (
        <PosFiadoModal
          total={pos.total}
          cliente={pos.clienteFiado}
          telefono={pos.telFiado}
          onCliente={pos.setClienteFiado}
          onTelefono={pos.setTelFiado}
          onCancel={() => pos.setFiadoOpen(false)}
          onSave={pos.grabarFiado}
        />
      )}

      {pos.detalle ? (
        <PosModal>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[16px] font-medium text-foreground">Detalle de venta</p>
              <button type="button" className="text-[13px] text-[#008060]" onClick={() => pos.setDetalle(null)}>
                Cerrar
              </button>
            </div>
            <p className="text-[14px] text-foreground">{pos.detalle.descripcion || 'Venta'}</p>
            <p className="text-[13px] text-muted">
              {pos.detalle.canal} · S/ {Number(pos.detalle.montoTotal || 0).toFixed(2)}
            </p>
            {pos.detalle.cliente ? <p className="text-[13px] text-muted">Cliente: {pos.detalle.cliente}</p> : null}
            <p className="text-[13px] text-muted">Estado: {pos.detalle.estado || 'PENDING'}</p>
            {String(pos.detalle.estado || '').toUpperCase() !== 'ANULADA' ? (
              <div className="space-y-2">
                <Button
                  variant="secondary"
                  className="h-11 w-full"
                  onClick={() => {
                    setTicketDevolucion(pos.detalle!.id);
                    setDevolucion(true);
                    pos.setDetalle(null);
                  }}
                >
                  Devolver o cambiar
                </Button>
                <Button variant="ghost" className="h-10 w-full" onClick={() => void conClave(() => void pos.anular(pos.detalle!.id))}>
                  Anular venta
                </Button>
              </div>
            ) : null}
          </div>
        </PosModal>
      ) : null}

      {trasClave ? (
        <ClaveSupervisor
          onCerrar={() => setTrasClave(null)}
          onLista={() => {
            const accion = trasClave;
            setTrasClave(null);
            accion();
          }}
        />
      ) : null}
      {consulta ? <PosConsulta catalogo={pos.catalogo} onCerrar={() => setConsulta(false)} /> : null}
      {devolucion ? (
        <PosDevolucion
          ventas={pos.ventasHoy}
          catalogo={pos.catalogo}
          ticketInicial={ticketDevolucion}
          onCerrar={() => setDevolucion(false)}
          onListo={(mensaje) => {
            setDevolucion(false);
            pos.avisar(mensaje);
          }}
        />
      ) : null}

      {escaner ? (
        <EscanerPantalla
          modoInicial="venta"
          onCerrar={() => setEscaner(false)}
          onAgregarVenta={({ producto, delta, precio }) => {
            const enAlmacen = pos.ubicacion === 'Almacén';
            pos.sumarEscaneo(
              {
                id: producto.id,
                nombre: producto.nombre,
                precio,
                costo: producto.costo,
                stock: enAlmacen ? producto.stockAlmacen : producto.stock,
                stockTienda: producto.stock,
                stockAlmacen: producto.stockAlmacen,
                sku: producto.sku,
                barcode: producto.barcode,
                imagen: producto.imagen,
              },
              delta
            );
          }}
        />
      ) : null}
    </PosShell>
  );
}
