'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';

type PromptInstalar = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function appEnStandalone() {
  if (typeof window === 'undefined') return false;
  const standalone = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = 'standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return standalone || iosStandalone;
}

export function useAppStandalone() {
  const [standalone, setStandalone] = useState(true);

  useEffect(() => {
    const sync = () => setStandalone(appEnStandalone());
    sync();
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener('change', sync);
    window.addEventListener('appinstalled', sync);
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('appinstalled', sync);
    };
  }, []);

  return standalone;
}

export function BotonInstalar({ discreto = false, className = '' }: { discreto?: boolean; className?: string }) {
  const standalone = useAppStandalone();
  const [prompt, setPrompt] = useState<PromptInstalar | null>(null);
  const [modal, setModal] = useState(false);
  const [instalada, setInstalada] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as PromptInstalar);
    };
    const onInstalled = () => {
      setPrompt(null);
      setInstalada(true);
      setModal(false);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (standalone) setModal(false);
  }, [standalone]);

  if (standalone || instalada) return null;

  const instalar = async () => {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
      setPrompt(null);
      if (choice.outcome === 'accepted') setInstalada(true);
      return;
    }
    setModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void instalar()}
        className={`${
          discreto
            ? 'mt-ds-4 block text-[13px] font-semibold text-[#1A1A1A] underline decoration-[#1A1A1A]/50 underline-offset-2 dark:text-[#F4F0E8] dark:decoration-[#F4F0E8]/50'
            : 'glass-button h-9 px-3 text-[13px] font-semibold text-[#1A1A1A] dark:text-[#F4F0E8]'
        } ${className}`.trim()}
      >
        Instalar app
      </button>
      {modal ? (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="instalar-app-titulo"
          onClick={() => setModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#D0D5DD] bg-white p-5 text-[#1A1A1A] shadow-lg dark:border-[#2A3038] dark:bg-[#0C0E11] dark:text-[#F4F0E8]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="instalar-app-titulo" className="text-[16px] font-semibold">
              Instalar en iPhone
            </h2>
            <p className="mt-1 text-[13px] font-medium leading-snug text-[#2C2C2C] dark:text-[#E8E2D6]">
              En Safari, POS Flow se agrega a la pantalla de inicio en tres pasos.
            </p>
            <ol className="mt-4 space-y-2.5 text-[13px] font-medium leading-snug text-[#1A1A1A] dark:text-[#F4F0E8]">
              <li>1. Toca Compartir, el cuadrado con la flecha hacia arriba.</li>
              <li>2. Toca Agregar a pantalla de inicio.</li>
              <li>3. Confirma con Agregar.</li>
            </ol>
            <p className="mt-3 text-[13px] font-medium text-[#2C2C2C] dark:text-[#E8E2D6]">
              Ábrela desde el ícono para usarla a pantalla completa.
            </p>
            <Button variant="primary" className="mt-4 h-10 w-full" onClick={() => setModal(false)}>
              Entendido
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
