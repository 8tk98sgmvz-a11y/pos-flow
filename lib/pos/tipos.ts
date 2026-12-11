export type ProductoPos = {
  id: string;
  nombre: string;
  precio: number;
  costo: number;
  stock: number;
  sku: string;
  imagen: string;
};

export type ItemCarrito = ProductoPos & { quantity: number };

export type TicketSnap = {
  items: { nombre: string; quantity: number; precio: number }[];
  total: number;
  canal: string;
  recibido: number;
  vuelto: number;
};

export type VentaHoy = {
  id: string;
  createdAt: string;
  montoTotal: number;
  canal: string;
  descripcion: string;
  estado?: string;
  cliente?: string;
};
