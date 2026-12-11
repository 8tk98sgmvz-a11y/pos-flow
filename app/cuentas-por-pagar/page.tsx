import { redirect } from 'next/navigation';

export default function CuentasPorPagarPage() {
  redirect('/cuentas?tab=pagar');
}
