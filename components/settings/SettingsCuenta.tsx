'use client';

import Link from 'next/link';
import { cerrarSesionLocal } from '@/lib/centro/sesion';
import { useCuentaPerfil } from '@/lib/shell/use-cuenta-perfil';
import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';

export function SettingsCuenta() {
  const perfil = useCuentaPerfil();

  return (
    <AjustePanel titulo="Cuenta y sesión" ayuda="El acceso queda ligado al correo autenticado.">
      <AjusteFila titulo="Correo" ayuda="Usuario de esta sesión.">
        <span className="max-w-[12rem] truncate text-[14px] text-foreground">{perfil.correo || '—'}</span>
      </AjusteFila>
      <AjusteFila titulo="Base de datos" ayuda="Datos del negocio en esta cuenta.">
        <span className="text-[13px] text-muted">Activa</span>
      </AjusteFila>
      <div className="space-y-1 border-t border-white/10 px-4 py-3">
        <Link href="/login" className="block rounded-lg px-2 py-2.5 text-[15px] hover:bg-white/5">
          Agregar o cambiar cuenta
        </Link>
        <button
          type="button"
          className="block w-full rounded-lg px-2 py-2.5 text-left text-[15px] text-danger hover:bg-white/5"
          onClick={() => void cerrarSesionLocal().then(() => { window.location.href = '/login'; })}
        >
          Cerrar sesión
        </button>
      </div>
    </AjustePanel>
  );
}
