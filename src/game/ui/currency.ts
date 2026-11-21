import { icon } from '../icons';

/** Plain UI copy, escaped before replacing currency amounts with coin artwork. */
export function currencyText(text: string) {
  return text
    .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
    .replace(
      /([+-]?\d[\d,]*)\s+gold\b/gi,
      (_match, amount: string) =>
        `<span class="gold-amount">${amount}${icon('gold', ' gold')}</span>`,
    );
}

export function goldAmount(amount: number, signed = false) {
  return currencyText(`${signed && amount > 0 ? '+' : ''}${amount} gold`);
}
