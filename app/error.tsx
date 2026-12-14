'use client';

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1A1A1A]">No se pudo cargar</h1>
      <p className="mt-2 text-[14px] text-[#616161]">La pantalla falló al renderizar. Puedes reintentar.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 h-10 w-fit rounded-xl bg-[#1A1A1A] px-4 text-[13px] font-semibold text-white"
      >
        Reintentar
      </button>
    </main>
  );
}
