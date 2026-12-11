import { registrarFiadoAbierto } from '@/lib/fiados/api';
import { registrarPorPagarAbierta } from '@/lib/cxp/api';
import { money } from '@/lib/money';
import type { LadoCuenta } from './tag';

export async function altaCuenta(
  lado: LadoCuenta,
  input: { nombre: string; monto: number; descripcion?: string }
) {
  const nombre = String(input.nombre || '').trim();
  const monto = money(Number(input.monto || 0));
  if (!nombre || monto <= 0) return false;

  if (lado === 'cxc') {
    await registrarFiadoAbierto({
      cliente: nombre,
      descripcion: input.descripcion?.trim() || 'Fiado',
      monto,
    });
    return true;
  }

  await registrarPorPagarAbierta({
    proveedor: nombre,
    descripcion: input.descripcion?.trim() || 'Factura',
    monto,
  });
  return true;
}
