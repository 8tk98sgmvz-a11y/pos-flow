export type ProductoPos = {
  id: string;
  nombre: string;
  precio: number;
  costo: number;
  /** Stock de la ubicación que se está vendiendo. */
  stock: number;
  stockTienda?: number;
  stockAlmacen?: number;
  stockMinimo?: number;
  sku: string;
  barcode?: string;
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
