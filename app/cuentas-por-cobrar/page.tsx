import { redirect } from 'next/navigation';

export default function CuentasPorCobrarPage() {
  redirect('/cuentas?tab=cobrar');
}
