export const SECCIONES = [
  { id: 'negocio', label: 'Negocio' },
  { id: 'pasarelas', label: 'Pasarelas' },
  { id: 'cuadre', label: 'Caja y cuadre' },
  { id: 'apariencia', label: 'Apariencia' },
] as const;

export type SeccionId = (typeof SECCIONES)[number]['id'];
