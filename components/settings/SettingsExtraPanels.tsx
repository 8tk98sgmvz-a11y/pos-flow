'use client';

import Link from 'next/link';
import { AjusteFila } from '@/components/ajustes/ajuste-fila';
import { AjustePanel } from '@/components/ajustes/ajuste-panel';
import { AjusteSwitch } from '@/components/ajustes/ajuste-switch';
import { usePreferencias } from '@/lib/ajustes/use-preferencias';

export function SettingsEtiquetasPanel() {
  return (
    <AjustePanel titulo="Etiquetas" ayuda="Crea y ordena etiquetas para pedidos y cobros.">
      <div className="space-y-1 border-t border-[#E3E3E3] px-4 py-3">
        <Link
          href="/etiquetas"
          className="flex items-center justify-between rounded-lg px-2 py-2.5 text-[15px] hover:bg-[#F1F2F4]"
        >
          <span>Administrar etiquetas</span>
          <span className="text-[#616161]">›</span>
        </Link>
        <p className="px-2 pb-2 text-[12px] text-[#616161]">
          Buscar, crear al instante y ordenar por uso frecuente o alfabético.
        </p>
      </div>
    </AjustePanel>
  );
}

export function SettingsMercadosPanel() {
  return (
    <AjustePanel titulo="Mercados" ayuda="Canales donde vendes y cobras.">
      <AjusteFila titulo="Perú" ayuda="Mercado principal">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <AjusteFila titulo="Tienda física" ayuda="Ventas en mostrador / POS">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <AjusteFila titulo="WhatsApp" ayuda="Pedidos por mensaje">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <AjusteFila titulo="Online" ayuda="Catálogo y cobros digitales">
        <span className="text-[13px] text-[#616161]">Disponible</span>
      </AjusteFila>
    </AjustePanel>
  );
}

export function SettingsNotificacionesPanel() {
  const { p, poner } = usePreferencias();
  return (
    <AjustePanel titulo="Notificaciones" ayuda="Avisos locales en el dispositivo.">
      <AjusteFila titulo="Sonido al cobrar" ayuda="Feedback al confirmar venta">
        <AjusteSwitch
          label="Sonido al cobrar"
          checked={!!p.sonido}
          onChange={(v) => poner({ sonido: v })}
        />
      </AjusteFila>
      <AjusteFila titulo="Pedidos pendientes" ayuda="Resalta pedidos sin atender">
        <span className="text-[13px] text-[#616161]">Siempre</span>
      </AjusteFila>
    </AjustePanel>
  );
}

export function SettingsEquipoPanel() {
  return (
    <AjustePanel titulo="Equipo" ayuda="Acceso ligado a la cuenta autenticada.">
      <AjusteFila titulo="Propietario" ayuda="Cuenta principal de la tienda">
        <span className="text-[13px] text-[#008060]">● Activo</span>
      </AjusteFila>
      <p className="border-t border-[#E3E3E3] px-4 py-3 text-[12px] text-[#616161]">
        Roles adicionales se gestionan desde Cuenta y sesión.
      </p>
    </AjustePanel>
  );
}

export function SettingsFacturacionPanel() {
  return (
    <AjustePanel titulo="Facturación" ayuda="Datos fiscales usados en el negocio.">
      <AjusteFila titulo="Datos del negocio" ayuda="Nombre, RUC y contacto">
        <span className="text-[13px] text-[#616161]">Sección Negocio</span>
      </AjusteFila>
      <p className="border-t border-[#E3E3E3] px-4 py-3 text-[12px] text-[#616161]">
        Completa RUC y razón social en la sección Negocio.
      </p>
    </AjustePanel>
  );
}
