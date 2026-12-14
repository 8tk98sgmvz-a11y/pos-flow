export {};

declare global {
  interface Window {
    Izipay?: new (opts: { config: Record<string, unknown> }) => {
      LoadForm: (opts: {
        authorization: string;
        keyRSA: string;
        callbackResponse?: (respuesta: unknown) => void;
      }) => void;
    };
  }
}
