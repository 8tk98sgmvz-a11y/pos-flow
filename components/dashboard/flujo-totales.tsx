import Link from 'next/link';
import { Card, Text } from '@/components/ui';
import { CUENTAS_BANCO, type SaldosCuentas } from '@/lib/cuentas-banco';
import type { CuadreCuenta, CuadreCuentas } from '@/lib/flujo/cuadre';
import { FLUJO_RUTAS, rutaCuentaFlujo } from '@/lib/flujo/rutas';

function soles(n: number) {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function BadgesCuadre({ cuadre }: { cuadre?: CuadreCuenta }) {
  if (!cuadre) return null;
  const okLibro = cuadre.cuadre === 'CUADRADO';
  const okCaja = cuadre.conciliacion === 'RECONCILED';
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      <span
        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
          okLibro ? 'bg-[#E3F1DF] text-[#0C5132]' : 'bg-[#FDECEC] text-[#8E1B1B]'
        }`}
      >
        {cuadre.cuadre}
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
          okCaja ? 'bg-[#E8F1FB] text-[#1F4E9A]' : 'bg-[#FFF4D6] text-[#8A6A00]'
        }`}
      >
        {cuadre.conciliacion}
      </span>
    </div>
  );
}

export function FlujoTotales({
  enCaja,
  billeteras = 0,
  cuentas,
  cobradas,
  porLiquidarNeto,
  porLiquidarBruto,
  comisiones,
  fiadosMonto,
  fiadosN,
  cuadreCuentas,
}: {
  enCaja: number;
  billeteras?: number;
  cuentas?: SaldosCuentas;
  cobradas: number;
  porLiquidarNeto: number;
  porLiquidarBruto: number;
  comisiones: number;
  fiadosMonto: number;
  fiadosN: number;
  cuadreCuentas?: CuadreCuentas | null;
}) {
  return (
    <div className="mb-ds-5 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
      {cuentas
        ? CUENTAS_BANCO.map((cuenta) => {
            const saldo = Number(cuentas[cuenta.id] || 0);
            const negativo = saldo < 0;
            return (
              <Link key={cuenta.id} href={rutaCuentaFlujo(cuenta.id)} prefetch className="block">
              <Card
                className="border-l-4 p-4 hover:bg-[#F7F8FA]"
                style={{ borderLeftColor: negativo ? '#d92d20' : cuenta.color }}
              >
                <div className="flex items-center gap-2">
                  {cuenta.id === 'EFECTIVO' ? (
                    <span
                      className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: cuenta.color }}
                    >
                      {cuenta.iniciales}
                    </span>
                  ) : (
                    <span className="inline-flex h-7 items-center rounded-lg bg-white px-1.5 ring-1 ring-black/10">
                      <img src={cuenta.img} alt="" className="h-5 w-[72px] object-contain object-left" />
                    </span>
                  )}
                  <Text variant="caption">{cuenta.label}</Text>
                </div>
                <Text
                  as="p"
                  variant="title"
                  className={`mt-2 text-[28px] font-semibold tabular-nums tracking-[-0.03em] ${
                    negativo ? 'text-[#d92d20]' : ''
                  }`}
                  style={negativo ? undefined : { color: cuenta.color }}
                >
                  {soles(saldo)}
                </Text>
                <Text variant="caption" className="mt-2">
                  Ledger {soles(cuadreCuentas?.[cuenta.id]?.ledger ?? saldo)}
                </Text>
                <BadgesCuadre cuadre={cuadreCuentas?.[cuenta.id]} />
              </Card>
              </Link>
            );
          })
        : (
          <>
            <Link href={rutaCuentaFlujo('EFECTIVO')} prefetch className="block">
            <Card className="border-l-4 border-l-[#008060] p-4 hover:bg-[#F7F8FA]">
              <Text variant="caption">Efectivo en caja</Text>
              <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#008060]">
                S/ {enCaja.toFixed(2)}
              </Text>
              <Text variant="caption" className="mt-2">
                {cobradas} cobros · solo efectivo del cajón
              </Text>
            </Card>
            </Link>
            <Link href={FLUJO_RUTAS.hub} prefetch className="block">
            <Card className="border-l-4 border-l-[#008060] p-4 hover:bg-[#F7F8FA]">
              <Text variant="caption">Bancos</Text>
              <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#008060]">
                S/ {billeteras.toFixed(2)}
              </Text>
              <Text variant="caption" className="mt-2">
                BCP, BBVA e Interbank. Yape entra a BCP y Plin a BBVA.
              </Text>
            </Card>
            </Link>
          </>
        )}
      <Link href={FLUJO_RUTAS.porLiquidar} prefetch className="block">
      <Card className="border-l-4 border-l-[#2C6ECB] p-4 hover:bg-[#F7F8FA]">
        <Text variant="caption">Por liquidar · pasarela</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#1F4E9A]">
          S/ {(cuadreCuentas?.POR_LIQUIDAR?.ledger ?? porLiquidarNeto).toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          Neto pendiente · bruto S/ {porLiquidarBruto.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-1">
          Ledger {soles(cuadreCuentas?.POR_LIQUIDAR?.ledger ?? porLiquidarNeto)}
        </Text>
        <BadgesCuadre cuadre={cuadreCuentas?.POR_LIQUIDAR} />
      </Card>
      </Link>
      <Link href={FLUJO_RUTAS.comisiones} prefetch className="block">
      <Card className="border-l-4 border-l-[#8A6A00] p-4 hover:bg-[#F7F8FA]">
        <Text variant="caption">Comisiones</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#8A6A00]">
          S/ {comisiones.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          Retenido por la pasarela sobre el bruto
        </Text>
      </Card>
      </Link>
      <Link href={FLUJO_RUTAS.fiados} prefetch className="block">
      <Card className="border-l-4 border-l-[#B98900] p-4 hover:bg-[#F7F8FA]">
        <Text variant="caption">Por cobrar · no entra a caja</Text>
        <Text as="p" variant="title" className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#8A6A00]">
          S/ {fiadosMonto.toFixed(2)}
        </Text>
        <Text variant="caption" className="mt-2">
          {fiadosN} fiados del período
        </Text>
      </Card>
      </Link>
    </div>
  );
}
