import Link from 'next/link';
import { Card, Text } from '@/components/ui';
import { cajaEnAlerta, montoCentro, notaCaja } from '@/lib/centro/nota-caja';
import { Money } from './money';

export function DashboardKpis({
  cajon,
  digitalHoy,
  ventasHoy,
  fiadosHoy = 0,
  arqueoHoy,
  cxcTotal,
  cxcN,
  cxpTotal,
  cxpN,
}: {
  cajon: number;
  digitalHoy: number;
  ventasHoy: number;
  fiadosHoy?: number;
  arqueoHoy: { declarado: number; diferencia: number } | null;
  cxcTotal: number;
  cxcN: number;
  cxpTotal: number;
  cxpN: number;
}) {
  const nota = notaCaja(ventasHoy, arqueoHoy, digitalHoy, fiadosHoy);
  const cajaAlerta = cajaEnAlerta(ventasHoy, arqueoHoy);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-ds-3">
      <Link href="/arqueo" className="block">
        <Card className="p-ds-5 h-full">
          <Text variant="caption">En caja</Text>
          <div className="mt-ds-2">
            <Money value={montoCentro(cajon)} />
          </div>
          <Text variant="caption" className={`mt-ds-3 ${cajaAlerta ? 'text-warning' : ''}`}>
            {nota}
          </Text>
        </Card>
      </Link>

      <Link href="/cuentas?tab=cobrar" className="block">
        <Card className="p-ds-5 h-full">
          <Text variant="caption">Te deben</Text>
          <div className="mt-ds-2">
            <Money value={montoCentro(cxcTotal)} />
          </div>
          <Text variant="caption" className="mt-ds-3">
            {cxcN} fiados por cobrar
          </Text>
        </Card>
      </Link>

      <Link href="/cuentas?tab=pagar" className="block">
        <Card className="p-ds-5 h-full">
          <Text variant="caption">Debes</Text>
          <div className="mt-ds-2">
            <Money value={montoCentro(cxpTotal)} />
          </div>
          <Text variant="caption" className="mt-ds-3">
            {cxpN} cuentas
          </Text>
        </Card>
      </Link>
    </div>
  );
}
