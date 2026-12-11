/** Minúsculas y sin tildes. No muta la cadena de entrada. */
export function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

/** Devuelve el mismo array si no hay query; si hay, un array nuevo. */
export function filterByQuery<T>(
  items: readonly T[],
  query: string,
  pick: (item: T) => string | string[]
): readonly T[] {
  const q = normalizeSearch(query);
  if (!q) return items;
  return items.filter((item) => {
    const raw = pick(item);
    const parts = Array.isArray(raw) ? raw : [raw];
    return parts.some((part) => normalizeSearch(String(part || '')).includes(q));
  });
}
