import type { PaymentProviderAdapter, ProveedorPago } from './contrato';
import { adaptadorCulqi } from './proveedores/culqi';
import { adaptadorIzipay } from './proveedores/izipay';
import { adaptadorManual } from './proveedores/manual';

export const ADAPTADORES: Record<ProveedorPago, PaymentProviderAdapter> = {
  izipay: adaptadorIzipay,
  culqi: adaptadorCulqi,
  manual: adaptadorManual,
};

export function adaptadorDe(id: ProveedorPago) {
  return ADAPTADORES[id];
}
