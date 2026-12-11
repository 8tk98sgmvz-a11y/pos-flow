import { registrarGasto, registrarIngreso, type CanalGasto } from '@/lib/caja';
import { marcarFiadoPagado } from '@/lib/fiados/api';
import { marcarPorPagarPagada } from '@/lib/cxp/api';
import { money } from '@/lib/money';
import { abonosDe, saldoDe } from './saldo';
import { tagCuenta, type Bolsillo, type LadoCuenta } from './tag';

function canalDe(b: Bolsillo): CanalGasto {
  if (b === 'YAPE') return 'YAPE';
  if (b === 'PLIN') return 'PLIN';
  if (b === 'BANCO') return 'BANCO';
  return 'EFECTIVO';
}

export async function abonarCuenta(p: {
  lado: LadoCuenta;
  id: string;
  nombre: string;
  montoOriginal: number;
  monto: number;
  bolsillo: Bolsillo;
  liquidar?: boolean;
}) {
  const hist = await abonosDe(p.lado, p.id);
  const saldo = saldoDe(p.montoOriginal, hist);
  const monto = money(p.liquidar ? saldo : p.monto);
  if (monto <= 0 || monto > saldo + 0.001) return false;

  const tag = tagCuenta(p.lado, p.id);
  const desc = p.lado === 'cxc' ? `Cobro ${p.nombre} ${tag}` : `Pago ${p.nombre} ${tag}`;
  const canal = canalDe(p.bolsillo);

  if (p.lado === 'cxc') await registrarIngreso({ descripcion: desc, monto, canal });
  else await registrarGasto({ descripcion: desc, monto, canal, categoria: 'Proveedores' });

  if (money(saldo - monto) <= 0) {
    if (p.lado === 'cxc') await marcarFiadoPagado(p.id);
    else await marcarPorPagarPagada(p.id);
  }
  return true;
}
