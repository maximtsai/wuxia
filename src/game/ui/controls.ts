import { commandIcon, icon } from '../icons';
import { sprite } from './atlas';
import { currencyText } from './currency';

/** One option row: label, scene command, key hint, and whether it is disabled. */
export type OptionItem = [
  label: string,
  command: string,
  key: string,
  disabled?: boolean,
];
/** The ☰ Menu toggle plus, when open, its list of commands. */
export function optionsMenu(open: boolean, items: OptionItem[]) {
  return `<div class="options"><button class="options-toggle" data-command="options" data-value="" aria-label="Options" aria-expanded="${open}" title="Options (O)"><span aria-hidden="true">☰</span> Menu</button>${
    open
      ? `<nav class="options-menu glass" aria-label="Options">${items
          .map(
            ([label, command, key, disabled]) =>
              `<button data-command="${command}" data-value="" aria-label="${label}" ${disabled ? 'disabled' : ''}><span class="option-label">${commandIcon(command) ? icon(commandIcon(command)!) : ''}${label}</span>${key ? `<kbd class="kbd-only">${key}</kbd>` : ''}</button>`,
          )
          .join('')}</nav>`
      : ''
  }</div>`;
}
/** A plain command button; the scene's click handler reads the data attributes. */
export function button(
  label: string,
  command: string,
  value = '',
  disabled = false,
  art?: string,
  accessibleLabel = label,
) {
  return `<button aria-label="${accessibleLabel}" data-command="${command}" data-value="${value}" ${disabled ? 'disabled' : ''}>${art ? sprite(art, 'item-icon') : commandIcon(command) ? icon(commandIcon(command)!) : ''}${currencyText(label)}</button>`;
}
