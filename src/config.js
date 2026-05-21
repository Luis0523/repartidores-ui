export const TARIFA_MINIMA = 15.00;

export function formatTarifa(valor) {
  const num = Number(valor);
  return num > 0 ? num : TARIFA_MINIMA;
}
