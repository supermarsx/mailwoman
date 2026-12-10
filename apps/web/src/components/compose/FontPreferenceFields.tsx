import { For, Show, type JSX } from 'solid-js';
import { loadCatalog, t } from '../../i18n';
import { COMPOSER_FONTS } from './fontCatalog.ts';
import { FONT_SIZE_MAX, FONT_SIZE_MIN, FONT_STYLES, fontCss, type FontStyle, type LayoutFont } from './fontPreferences.ts';
import './fontPreferenceFields.css';

void loadCatalog('compose-layout');
void loadCatalog('compose-format');

export function FontPreferenceFields(props: {
  id: string;
  labelledBy?: string;
  describedBy?: string;
  font: LayoutFont;
  disabled?: boolean;
  onChange: (font: LayoutFont) => void;
}): JSX.Element {
  function setSize(input: HTMLInputElement): void {
    const px = Math.round(input.valueAsNumber * 4 / 3);
    if (input.value === '') props.onChange({ ...props.font, size: undefined });
    else if (px >= FONT_SIZE_MIN && px <= FONT_SIZE_MAX) props.onChange({ ...props.font, size: px });
    else input.value = props.font.size ? String(props.font.size * 3 / 4) : '';
  }
  const color = () => {
    const hex = props.font.color;
    return hex?.length === 4 ? '#' + [...hex.slice(1)].map(char => char + char).join('') : hex ?? '#000000';
  };
  return <fieldset id={props.id} class="compose-font-fields" disabled={props.disabled} aria-labelledby={props.labelledBy} aria-describedby={props.describedBy}>
    <label>{t('layout-font-family')}
      <select value={props.font.family ?? ''} onChange={event => props.onChange({ ...props.font, family: event.currentTarget.value || undefined })}>
        <option value="">{t('layout-automatic')}</option>
        <Show when={props.font.family && !COMPOSER_FONTS.some(font => font.stack === props.font.family)}>
          <option value={props.font.family}>{props.font.family}</option>
        </Show>
        <For each={COMPOSER_FONTS}>{font => <option value={font.stack}>{font.label}</option>}</For>
      </select>
    </label>
    <label>{t('settings-compose-font-size')}
      <input type="number" min={6} max={96} step="0.25" placeholder={t('layout-automatic')} value={props.font.size ? props.font.size * 3 / 4 : ''} onChange={event => setSize(event.currentTarget)} />
    </label>
    <label>{t('settings-compose-font-style')}
      <select value={props.font.style ?? ''} onChange={event => props.onChange({ ...props.font, style: (event.currentTarget.value || undefined) as FontStyle | undefined })}>
        <option value="">{t('layout-automatic')}</option>
        <For each={FONT_STYLES}>{style => <option value={style}>{t(`layout-font-style-${style}`)}</option>}</For>
      </select>
    </label>
    <div class="compose-font-fields__color">
      <label>{t('layout-font-color')}
        <input type="color" value={color()} onChange={event => props.onChange({ ...props.font, color: event.currentTarget.value })} />
      </label>
      <button type="button" class="btn btn--ghost" disabled={!props.font.color} onClick={() => props.onChange({ ...props.font, color: undefined })}>{t('layout-automatic')}</button>
    </div>
    <p class="compose-font-fields__sample" style={fontCss(props.font)} aria-label={t('cfmt-font-preview')}>{t('cfmt-font-sample')}</p>
  </fieldset>;
}
