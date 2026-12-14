export type VentaFlujo = {
  id?: string;
  createdAt?: string;
  montoTotal?: number;
  canal?: string;
  descripcion?: string;
  estado?: string;
  cliente?: string;
  partes?: string;
};

export type FiltroFlujo = 'hoy' | 'ayer' | 'mes' | 'todo' | 'rango';

export type PendienteFlujo = {
  id: string;
  createdAt: string;
  montoTotal: number;
  canal: string;
  descripcion: string;
  cliente?: string;
  partes?: string;
};
