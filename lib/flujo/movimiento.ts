import { registrarGasto, registrarIngreso, type CanalGasto } from '@/lib/caja';
import { money } from '@/lib/money';
import { labelCategoria } from './categorias';
import { tagNaturaleza, type Naturaleza } from './naturaleza';
import { guardarUltimoBolsillo } from './preferencias';

export async function registrarMovimiento(p: {
  naturaleza: Naturaleza;
  monto: number;
  bolsillo: CanalGasto;
  categoria?: string;
  nota?: string;
}) {
  const monto = money(Number(p.monto || 0));
  if (monto <= 0) return false;

  const cat = String(p.categoria || '').trim();
  const nota = String(p.nota || '').trim();
  const titulo =
    nota ||
    (cat ? labelCategoria(cat) : p.naturaleza === 'aporte' ? 'Entrada' : p.naturaleza === 'retiro' ? 'Retiro' : 'Salida');
  // Sin categoría en UI: el tipo de movimiento (#nat) basta para Flujo de Caja / saldos.
  const tags = [tagNaturaleza(p.naturaleza), cat ? `#cat:${cat}` : ''].filter(Boolean).join(' ');
  const desc = `${titulo} ${tags}`.trim();

  if (p.naturaleza === 'aporte') {
    await registrarIngreso({ descripcion: desc, monto, canal: p.bolsillo });
  } else {
    await registrarGasto({
      descripcion: desc,
      monto,
      canal: p.bolsillo,
      categoria: p.naturaleza === 'retiro' ? 'Retiro' : cat || 'Operativo',
    });
  }

  guardarUltimoBolsillo(p.bolsillo);
  // apiSend en caja ya dispara pingLive → Inicio / POS / Flujo se refrescan juntos.
  return true;
}
