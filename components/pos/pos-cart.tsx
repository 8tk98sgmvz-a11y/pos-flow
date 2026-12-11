import { Button, Card, Text } from '@/components/ui';
import { PosCartLine } from './pos-cart-line';
import { PosCheckout } from './pos-checkout';
import type { PosCheckoutProps } from './pos-checkout-props';
import { PosVentaRapida } from './pos-venta-rapida';
import { PosVentasHoy, type VentaHoy } from './pos-ventas-hoy';

type Linea = { id: string; nombre: string; quantity: number; precio: number };

export function PosCart({
  carrito,
  onMas,
  onMenos,
  rapidaOpen,
  onAbrirRapida,
  onCerrarRapida,
  rapidaMonto,
  rapidaNota,
  onRapidaMonto,
  onRapidaNota,
  onAgregarRapida,
  ventasHoy,
  onAnular,
  onDetalle,
  ...pago
}: {
  carrito: Linea[];
  onMas: (id: string) => void;
  onMenos: (id: string) => void;
  rapidaOpen: boolean;
  onAbrirRapida: () => void;
  onCerrarRapida: () => void;
  rapidaMonto: string;
  rapidaNota: string;
  onRapidaMonto: (v: string) => void;
  onRapidaNota: (v: string) => void;
  onAgregarRapida: () => void;
  ventasHoy: VentaHoy[];
  onAnular: (id: string) => void;
  onDetalle: (v: VentaHoy) => void;
} & Omit<PosCheckoutProps, 'vacio'>) {
  return (
    <Card className="w-full rounded-2xl border border-[#E3E3E3] bg-white p-4 shadow-none lg:sticky lg:top-[4.5rem]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Text variant="headline">Carrito</Text>
        <Button variant="secondary" className="h-8 px-2.5 text-[12px]" onClick={onAbrirRapida}>
          Venta rápida
        </Button>
      </div>

      {rapidaOpen ? (
        <PosVentaRapida
          monto={rapidaMonto}
          nota={rapidaNota}
          onMonto={onRapidaMonto}
          onNota={onRapidaNota}
          onAgregar={onAgregarRapida}
          onCerrar={onCerrarRapida}
        />
      ) : null}

      {carrito.length === 0 ? (
        <Text variant="caption" className="mb-3">
          Toca un producto
        </Text>
      ) : (
        <div className="mb-4 space-y-2">
          {carrito.map((item) => (
            <PosCartLine
              key={item.id}
              nombre={item.nombre}
              quantity={item.quantity}
              precio={item.precio}
              onMas={() => onMas(item.id)}
              onMenos={() => onMenos(item.id)}
            />
          ))}
        </div>
      )}

      <PosCheckout {...pago} vacio={carrito.length === 0} />
      <PosVentasHoy ventas={ventasHoy} onAnular={onAnular} onDetalle={onDetalle} />
    </Card>
  );
}
