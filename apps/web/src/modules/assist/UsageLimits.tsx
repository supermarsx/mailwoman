import {For,type JSX} from 'solid-js';
import {t,loadCatalog} from '../../i18n';
void loadCatalog('assist');
import * as css from './styles.css.ts';
export const DEFAULT_USAGE_LIMITS={requestsPerMinute:0,requestsPer5h:0,requestsPerWeek:0,tokensPer5h:0,tokensPerWeek:0,maxOutputTokens:16000};
export type UsageLimits=typeof DEFAULT_USAGE_LIMITS;
export function validUsageLimits(value:unknown):value is UsageLimits{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const row=value as Record<string,unknown>;
 return Object.keys(row).length===6&&Object.keys(DEFAULT_USAGE_LIMITS).every(key=>typeof row[key]==='number'&&Number.isSafeInteger(row[key])&&Number(row[key])>=(key==='maxOutputTokens'?1:0)&&Number(row[key])<=(key==='maxOutputTokens'||key==='requestsPerMinute'?1000000:key.startsWith('requests')?1000000000:1000000000000));
}
export function UsageLimitsEditor(props:{value:UsageLimits;onChange:(value:UsageLimits)=>void;disabled?:boolean|undefined}):JSX.Element{
 return <fieldset disabled={props.disabled} class={css.field}><legend>{t('assist-limits-title')}</legend><p class={css.meta}>{t('assist-limits-help')}</p><For each={Object.keys(DEFAULT_USAGE_LIMITS) as (keyof UsageLimits)[]}>{key=><label class={css.field}>{t(`assist-limit-${key}`)}<input class={css.input} type="number" min={key==='maxOutputTokens'?1:0} max={key==='maxOutputTokens'||key==='requestsPerMinute'?1000000:key.startsWith('requests')?1000000000:1000000000000} step={1} value={props.value[key]} onInput={e=>props.onChange({...props.value,[key]:e.currentTarget.valueAsNumber})}/></label>}</For></fieldset>;
}
