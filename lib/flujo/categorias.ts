import type { Naturaleza } from './naturaleza';

export type CategoriaMov = {
  id: string;
  label: string;
  naturalezas: Naturaleza[];
};

export const CATEGORIAS: CategoriaMov[] = [
  { id: 'retiro-dueno', label: 'Retiro dueño', naturalezas: ['retiro'] },
  { id: 'caja-chica', label: 'Caja chica', naturalezas: ['aporte', 'gasto'] },
  { id: 'libre', label: 'Libre', naturalezas: ['aporte', 'gasto', 'retiro'] },
  { id: 'operacion', label: 'Operación', naturalezas: ['gasto', 'aporte'] },
  { id: 'insumos', label: 'Insumos', naturalezas: ['gasto'] },
  { id: 'servicio', label: 'Servicio', naturalezas: ['gasto'] },
  { id: 'personal', label: 'Personal', naturalezas: ['gasto'] },
];

export function categoriasDe(nat: Naturaleza) {
  return CATEGORIAS.filter((c) => c.naturalezas.includes(nat));
}

export function labelCategoria(id: string) {
  return CATEGORIAS.find((c) => c.id === id)?.label || id;
}
