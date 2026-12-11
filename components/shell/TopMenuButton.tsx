export function TopMenuButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
      aria-expanded={open}
      onClick={onToggle}
      className="glass-button flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-1.5 px-0"
    >
      <span className="block h-0.5 w-4 rounded-full bg-current" />
      <span className="block h-0.5 w-4 rounded-full bg-current" />
    </button>
  );
}
