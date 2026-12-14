import {
  buscarTarjeta,
  canjearTarjeta,
  emitirTarjeta,
  listarTarjetas,
  type TarjetaRegalo,
} from '@/lib/tarjetas-regalo';

export async function emitirTarjetaServicio(input: {
  codigo: string;
  saldo: number;
  nota?: string;
}): Promise<TarjetaRegalo> {
  return emitirTarjeta(input);
}

export async function canjearTarjetaServicio(input: {
  codigo?: string;
  id?: string;
  monto: number;
}): Promise<TarjetaRegalo> {
  return canjearTarjeta(input);
}

export { listarTarjetas, buscarTarjeta };
export type { TarjetaRegalo };
