import { commandIcon, icon } from '../icons';
import { sprite } from './atlas';
import { currencyText } from './currency';
import { t } from '../../text';

/** One option row: label, scene command, key hint, and whether it is disabled. */
export type OptionItem = [
  label: string,
  command: string,
  key: string,
  disabled?: boolean,
];
/**
 * The ☰ Menu toggle plus, when open, its list of commands. `labelled` adds
 * the word; a fight leaves it off.
 */
export function optionsMenu(
  open: boolean,
  items: OptionItem[],
  labelled = true,
) {
  return `<div class="options"><button class="options-toggle" data-command="options" data-value="" aria-label="${t('menu.options')}" aria-expanded="${open}" title="${t('menu.optionsKey')}"><span aria-hidden="true">☰</span>${labelled ? ` ${t('menu.menu')}` : ''}</button>${
    open
      ? `<nav class="options-menu glass" aria-label="${t('menu.options')}">${items
          .map(
            ([label, command, key, disabled]) =>
              `<button data-command="${command}" data-value="" aria-label="${label}" ${disabled ? 'disabled' : ''}><span class="option-label">${commandIcon(command) ? icon(commandIcon(command)!) : ''}${label}</span>${key ? `<kbd class="kbd-only">${key}</kbd>` : ''}</button>`,
          )
          .join('')}</nav>`
      : ''
  }</div>`;
}
/**
 * The options as a drawer that slides in from the right edge of the stage.
 * It sits outside the top-right tools so it can span the stage's height;
 * wrapped in `.options` so clicks inside it do not close it.
 */
export function optionsDrawer(items: OptionItem[], entering = false) {
  return `<div class="options options-drawer-wrap"><nav class="options-menu options-drawer${entering ? ' fx-enter-side' : ''}" aria-label="${t('menu.options')}">${items
    .map(
      ([label, command, key, disabled]) =>
        `<button data-command="${command}" data-value="" aria-label="${label}" ${disabled ? 'disabled' : ''}><span class="option-label">${commandIcon(command) ? icon(commandIcon(command)!) : ''}${label}</span>${key ? `<kbd class="kbd-only">${key}</kbd>` : ''}</button>`,
    )
    .join('')}</nav></div>`;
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
