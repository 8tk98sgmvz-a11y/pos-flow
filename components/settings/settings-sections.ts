export const SETTINGS_SECTIONS = [
  {
    id: 'negocio',
    label: 'Negocio',
    ayuda: 'Nombre, RUC y WhatsApp',
    grupo: 'Negocio',
  },
  {
    id: 'cuentas',
    label: 'Cuentas de cobro',
    ayuda: 'Yape, Plin, Efectivo y Banco',
    grupo: 'Negocio',
  },
  {
    id: 'equipo',
    label: 'Equipo',
    ayuda: 'Accesos y roles de la tienda',
    grupo: 'Negocio',
  },
  {
    id: 'inventario',
    label: 'Inventario y POS',
    ayuda: 'Lotes, venta y catálogo',
    grupo: 'Inventario y POS',
  },
  {
    id: 'pasarelas',
    label: 'Pasarelas',
    ayuda: 'Izipay y comisión tarjeta',
    grupo: 'Inventario y POS',
  },
  {
    id: 'etiquetas',
    label: 'Etiquetas',
    ayuda: 'Organiza pedidos y productos',
    grupo: 'Ventas',
  },
  {
    id: 'mercados',
    label: 'Mercados',
    ayuda: 'Canales y regiones de venta',
    grupo: 'Ventas',
  },
  {
    id: 'notificaciones',
    label: 'Notificaciones',
    ayuda: 'Avisos de pedidos y caja',
    grupo: 'Ventas',
  },
  {
    id: 'caja',
    label: 'Caja y cuadre',
    ayuda: 'Arqueo, efectivo y digital',
    grupo: 'Caja y cuadre',
  },
  {
    id: 'finanzas',
    label: 'Finanzas',
    ayuda: 'Flujo real y margen',
    grupo: 'Caja y cuadre',
  },
  {
    id: 'facturacion',
    label: 'Facturación',
    ayuda: 'Datos fiscales del negocio',
    grupo: 'Caja y cuadre',
  },
  {
    id: 'apariencia',
    label: 'Preferencias',
    ayuda: 'Cristal, sonido y contraste',
    grupo: 'Preferencias',
  },
  {
    id: 'cuenta',
    label: 'Cuenta y sesión',
    ayuda: 'Correo y cierre de sesión',
    grupo: 'Preferencias',
  },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]['id'];

export const SETTINGS_GRUPOS = [
  'Negocio',
  'Inventario y POS',
  'Ventas',
  'Caja y cuadre',
  'Preferencias',
] as const;
