export type PosCheckoutProps = {
  total: number;
  metodoPago: string;
  onMetodoPago: (m: string) => void;
  onFiado: () => void;
  recibido: string;
  onRecibido: (v: string) => void;
  efectivoCorto: boolean;
  rec: number;
  vuelto: number;
  onCobrar: () => void;
  textoCobrar?: string;
  pagador: string;
  onPagador: (v: string) => void;
  pidePagador: boolean;
  showReprint: boolean;
  onReprint: () => void;
  vacio: boolean;
  desglose?: {
    nombre: string;
    montoBruto: number;
    comisionPct: number;
    comisionMonto: number;
    montoNeto: number;
    modo?: string;
  } | null;
};
