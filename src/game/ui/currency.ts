import { icon } from '../icons';
import { language, t } from '../../text';
import { en } from '../../text/en.js';

/**
 * How a gold amount is written (`gold.amount`, "{n} gold" in English) as a
 * pattern that finds the number. Text not yet in the catalog is English, so
 * English is always looked for as well.
 */
/** A number, with the digit grouping languages use (commas, dots, thin spaces). */
const AMOUNT = '([+-]?\\d(?:[\\d,.\u00a0\u202f]*\\d)?)';
const patterns = new Map<string, RegExp>();
function goldPattern(template: string) {
  let found = patterns.get(template);
  if (!found) {
    const [before, after = ''] = template
      .split('{n}')
      .map((part) =>
        part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*'),
      );
    found = new RegExp(
      `${before}${AMOUNT}${after}${/\w$/.test(template) ? '\\b' : ''}`,
      'gi',
    );
    patterns.set(template, found);
  }
  return found;
}

/** Plain UI copy, escaped before replacing gold amounts with coin artwork. */
export function currencyText(text: string) {
  const coin = icon('gold', ` ${t('gold.word')}`);
  const templates = new Set([t('gold.amount'), en['gold.amount']]);
  let html = text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  for (const template of templates)
    html = html.replace(
      goldPattern(template),
      (_match, amount: string) =>
        `<span class="gold-amount" lang="${language()}">${amount}${coin}</span>`,
    );
  return html;
}

/** An amount of gold, shown with the coin. */
export function goldAmount(amount: number, signed = false) {
  return currencyText(
    t('gold.amount', { n: `${signed && amount > 0 ? '+' : ''}${amount}` }),
  );
}
