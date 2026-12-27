import { ADMIN_AJUSTES_LINKS } from '@/lib/shell/admin-nav';

/**
 * Ajustes = solo configuración del sistema (estilo Shopify Admin → Settings).
 * Las rutas salen de admin-nav para que menú, buscador y ?seccion coincidan.
 */

const META: Record<
  (typeof ADMIN_AJUSTES_LINKS)[number]['id'],
  { ayuda: string; grupo: 'Negocio' | 'Preferencias' }
> = {
  negocio: { ayuda: 'Nombre, RUC, WhatsApp y datos fiscales', grupo: 'Negocio' },
  cuentas: { ayuda: 'Efectivo, Yape, Plin y Banco', grupo: 'Negocio' },
  pasarelas: { ayuda: 'Izipay, Culqi o POS físico', grupo: 'Negocio' },
  equipo: { ayuda: 'Accesos de la tienda', grupo: 'Negocio' },
  ubicaciones: { ayuda: 'Tienda y almacén activos', grupo: 'Negocio' },
  caja: { ayuda: 'Cómo se cuenta el efectivo al cerrar', grupo: 'Preferencias' },
  apariencia: { ayuda: 'Modo oscuro, cristal, sonido y contraste', grupo: 'Preferencias' },
  cuenta: { ayuda: 'Correo y cierre de sesión', grupo: 'Preferencias' },
};

export const SETTINGS_SECTIONS = ADMIN_AJUSTES_LINKS.map((l) => ({
  id: l.id,
  label: l.label,
  href: l.href,
  ayuda: META[l.id].ayuda,
  grupo: META[l.id].grupo,
}));

export type SettingsSectionId = (typeof ADMIN_AJUSTES_LINKS)[number]['id'];

export const SETTINGS_GRUPOS = ['Negocio', 'Preferencias'] as const;

/** Ids viejos del menú anterior, para que el query no se pierda. */
const ALIAS: Record<string, SettingsSectionId> = {
  cuadre: 'caja',
  pasarela: 'pasarelas',
};

export function resolverSeccion(raw: string | null): SettingsSectionId | null {
  if (!raw) return null;
  if (ADMIN_AJUSTES_LINKS.some((s) => s.id === raw)) return raw as SettingsSectionId;
  return ALIAS[raw] ?? null;
}
