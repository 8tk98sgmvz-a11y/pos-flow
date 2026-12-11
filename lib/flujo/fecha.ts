export function fechaFlujo(createdAt?: string) {
  if (!createdAt) return '—';
  return new Date(createdAt).toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
