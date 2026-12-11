import type { StoreState } from './types';

/** Catálogo vacío. Un negocio nuevo no arranca con mouse, shampoo ni cargador de prueba. */
export const seed: StoreState = {
  shop: { name: '', phone: '', whatsapp: '' },
  cart: [],
  yapeChecks: [],
  products: [],
  sales: [],
  serials: [],
  customers: [],
  warranties: [],
  cashSession: null,
  cashHistory: [],
};

export const STORAGE_KEY = 'pos-flow-state-v1';
