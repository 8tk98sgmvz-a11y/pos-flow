import { SECCIONES, type SeccionId } from './ajuste-secciones';

export function AjusteNav({
  seccion,
  onSeccion,
}: {
  seccion: SeccionId;
  onSeccion: (id: SeccionId) => void;
}) {
  return (
    <nav className="glass-card grid grid-cols-2 gap-1 p-1.5 md:flex md:w-52 md:shrink-0 md:flex-col" aria-label="Secciones">
      {SECCIONES.map((item) => {
        const activo = item.id === seccion;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={activo ? 'page' : undefined}
            onClick={() => onSeccion(item.id)}
            className={`rounded-lg px-3 py-2 text-left text-[14px] font-medium ${
              activo ? 'glass-nav-link-active' : 'glass-nav-link hover:bg-white/5'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
