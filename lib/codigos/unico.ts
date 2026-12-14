/** Código numérico de 12 dígitos. No usa los prefijos 20–29 (peso y precio variable). */
export function codigoUnico(usados: Set<string>) {
  for (let i = 0; i < 8; i += 1) {
    const cola = `${Date.now()}${Math.floor(Math.random() * 900 + 100)}`.slice(-11);
    const codigo = `7${cola}`;
    if (!usados.has(codigo)) return codigo;
  }
  return `7${Date.now().toString().slice(-11)}`;
}
