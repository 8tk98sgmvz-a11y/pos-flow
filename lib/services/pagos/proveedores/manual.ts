import { randomBytes } from 'crypto';
import { calcularLiquidacion, type ConfigPasarela, type PaymentProviderAdapter } from '../contrato';

function referencia() {
  return `manual_${Date.now().toString(36)}_${randomBytes(3).toString('hex')}`;
}

export const adaptadorManual: PaymentProviderAdapter = {
  id: 'manual',
  nombre: 'POS físico / Manual',
  async createPaymentIntent(input, config) {
    const liquidacion = calcularLiquidacion(input.montoBruto, config.comisionPct);
    return {
      ...liquidacion,
      proveedor: 'manual',
      referenciaExterna: referencia(),
      estado: 'paid',
      modo: 'manual',
    };
  },
  async verifyPaymentStatus() {
    return 'paid';
  },
  async handleWebhook() {
    throw new Error('El POS físico no recibe webhooks');
  },
};
