import { crearTransferencia as crearTx, listarTransferencias as listarTx } from '@/lib/services/inventario';

export type Transferencia = {
  id: string;
  createdAt: string;
  origen: string;
  destino: string;
  sku: string;
  codigo: string;
  cantidad: number;
  nota: string;
  estado: string;
};

export async function listarTransferencias(): Promise<Transferencia[]> {
  const rows = await listarTx();
  return rows as Transferencia[];
}

export async function crearTransferencia(input: {
  origen: string;
  destino: string;
  sku?: string;
  codigo?: string;
  cantidad?: number;
  nota?: string;
}): Promise<Transferencia> {
  return (await crearTx(input)) as Transferencia;
}
