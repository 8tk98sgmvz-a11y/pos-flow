'use client';

import { useEffect, useState } from 'react';

type Checkout = {
  transactionId: string;
  orderNumber: string;
  authorization: string;
  merchantCode: string;
  amount: string;
  keyRsa: string;
  modo: string;
  fecha: string;
};

type Props = {
  token: string;
  nombre: string;
  monto: number;
  estadoInicial: string;
  checkout: Checkout | null;
  urlExterna: string;
};

export function CobroIzipay({ token, nombre, monto, estadoInicial, checkout, urlExterna }: Props) {
  const [estado, setEstado] = useState(estadoInicial);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (estado === 'paid' || estado === 'settled' || estado === 'failed') return;
    const timer = setInterval(() => {
      void fetch(`/api/pagos/cobro/${token}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          if (data?.estado) setEstado(String(data.estado));
        })
        .catch(() => undefined);
    }, 3000);
    return () => clearInterval(timer);
  }, [estado, token]);

  const pagar = () => {
    if (!checkout) return;
    const src =
      checkout.modo === 'produccion'
        ? 'https://checkout.izipay.pe/payments/v1/js/index.js'
        : 'https://sandbox-checkout.izipay.pe/payments/v1/js/index.js';
    const abrir = () => {
      const Clase = window.Izipay;
      if (!Clase) {
        setAviso('Izipay no cargó el formulario.');
        return;
      }
      const checkoutUi = new Clase({
        config: {
          transactionId: checkout.transactionId,
          action: 'pay',
          merchantCode: checkout.merchantCode,
          order: {
            orderNumber: checkout.orderNumber,
            currency: 'PEN',
            amount: checkout.amount,
            processType: 'AT',
            merchantBuyerId: 'posflow',
            dateTimeTransaction: checkout.fecha,
          },
          billing: {
            firstName: 'Cliente',
            lastName: 'Mostrador',
            email: 'cobro@posflow.pe',
            phoneNumber: '999999999',
            street: 'Tienda',
            city: 'Lima',
            state: 'Lima',
            country: 'PE',
            postalCode: '15001',
            documentType: 'DNI',
            document: '00000000',
          },
        },
      });
      checkoutUi.LoadForm({
        authorization: checkout.authorization,
        keyRSA: checkout.keyRsa,
        callbackResponse: (respuesta: unknown) => {
          const cuerpo = JSON.stringify(respuesta ?? {});
          const firma =
            respuesta && typeof respuesta === 'object' && 'signature' in respuesta
              ? String((respuesta as { signature?: string }).signature || '')
              : '';
          void fetch(`/api/pagos/cobro/${token}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', signature: firma },
            body: cuerpo,
          }).catch(() => undefined);
          setAviso('Izipay recibió la respuesta. Esta pantalla se actualiza al confirmarse.');
        },
      });
    };
    if (window.Izipay) {
      abrir();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = abrir;
    script.onerror = () => setAviso('No se pudo cargar el formulario de Izipay.');
    document.head.appendChild(script);
  };

  const pagado = estado === 'paid' || estado === 'settled';

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center bg-[#F6F6F7] px-4 py-10 text-[#202223]">
      <article className="rounded-xl border border-[#E3E3E3] bg-white p-5">
        <p className="text-[13px] text-[#616161]">{nombre}</p>
        <p className="mt-1 text-[28px] font-semibold tabular-nums tracking-[-0.03em]">S/ {monto.toFixed(2)}</p>
        {pagado ? (
          <p className="mt-4 rounded-lg bg-[#CDFEE1] px-3 py-2 text-[14px] font-medium text-[#0C5132]" role="status">
            Pagado
          </p>
        ) : estado === 'failed' ? (
          <p className="mt-4 rounded-lg bg-[#FEE9E8] px-3 py-2 text-[14px] text-[#8E1F0B]" role="status">
            Este cobro ya no está disponible.
          </p>
        ) : checkout ? (
          <button
            type="button"
            onClick={pagar}
            className="mt-4 h-11 w-full rounded-lg bg-[#1A1A1A] text-[14px] font-medium text-white"
          >
            Pagar con Izipay
          </button>
        ) : urlExterna ? (
          <a href={urlExterna} className="mt-4 block text-center text-[14px] font-medium text-[#008060]">
            Continuar al pago
          </a>
        ) : (
          <p className="mt-4 text-[14px] text-[#616161]">Esperando pago…</p>
        )}
        {aviso ? <p className="mt-3 text-[13px] leading-5 text-[#616161]">{aviso}</p> : null}
      </article>
    </main>
  );
}
