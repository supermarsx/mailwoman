import {For, Show, type JSX} from 'solid-js';
import {backgroundGradient, styles, type BackgroundEffect, type BackgroundStyle} from '../../../backgroundEffect.ts';
import {BackgroundLayer} from '../../../components/BackgroundLayer.tsx';
import {t} from '../../../i18n';
import {AdminSubsection} from '../AdminSubsection.tsx';
import * as css from './backgroundEditor.css.ts';

const examples: Record<BackgroundStyle,BackgroundEffect> = {
  linear:{style:'linear',colors:['#173765','#216b89','#69c6ac'],angle:125,opacity:100,animated:false},
  radial:{style:'radial',colors:['#ffce98','#ce6a86','#392e66'],angle:310,opacity:100,animated:false},
  lights:{style:'lights',colors:['#24bed2','#8765ee','#10182f'],angle:302,opacity:90,animated:false},
  aurora:{style:'aurora',colors:['#83f9ce','#248799','#141b4a'],angle:155,opacity:90,animated:true},
};

export function BackgroundEditor(props: {
  value: BackgroundEffect | null | undefined;
  image: string | undefined;
  name: string;
  disabled: boolean;
  onChange: (effect: BackgroundEffect | undefined) => void;
}): JSX.Element {
  const label = (name:string) => t(`admin-branding-effect-${name}`);
  const patch = (change:Partial<BackgroundEffect>) => {
    if (props.value && !props.disabled) props.onChange({...props.value,...change});
  };
  return <AdminSubsection title={label('title')} description={label('help')}>
    <div class={css.examples}>
      <button type="button" class={css.option} disabled={props.disabled} aria-pressed={!props.value}
        onClick={()=>props.onChange(undefined)}><span class={css.swatch}/>{label('none')}</button>
      <For each={styles}>{style=>
        <button type="button" class={css.option} disabled={props.disabled} aria-pressed={props.value?.style===style}
          onClick={()=>props.onChange(examples[style])}>
          <span class={css.swatch}><BackgroundLayer effect={{...examples[style],animated:false}}/></span>
          {label(style)}
        </button>
      }</For>
    </div>
    <div class={css.layout}>
      <figure class={css.figure}>
        <div class={css.scene}>
          <Show when={props.image}>{url=><img alt="" class={css.image} src={url()}/>}</Show>
          <Show when={props.value}>{effect=><BackgroundLayer effect={effect()}/>}</Show>
          <div class={css.card} aria-hidden="true"><strong dir="auto">{props.name || 'Mailwoman'}</strong>
            <span class={css.mockField}/><span class={css.mockField}/><span class={css.mockButton}/>
          </div>
        </div>
        <figcaption>{label('preview')}</figcaption>
      </figure>
      <Show when={props.value}>{effect=>
        <div class={css.controls}>
          <div class={css.palette}>
            <For each={[0,1,2] as const}>{index=>
              <label class={css.color}>{t('admin-branding-effect-color',{number:index+1})}
                <input type="color" disabled={props.disabled} value={effect().colors[index]}
                  onInput={e=>{
                    const colors: BackgroundEffect['colors']=[...effect().colors];
                    colors[index]=e.currentTarget.value;
                    patch({colors});
                  }}/>
                <code>{effect().colors[index]}</code>
              </label>
            }</For>
          </div>
          <label>{label('angle')} · {effect().angle}°
            <input type="range" min="0" max="360" disabled={props.disabled} value={effect().angle}
              onInput={e=>patch({angle:e.currentTarget.valueAsNumber})}/>
          </label>
          <label>{label('opacity')} · {effect().opacity}%
            <input type="range" min="0" max="100" disabled={props.disabled} value={effect().opacity}
              onInput={e=>patch({opacity:e.currentTarget.valueAsNumber})}/>
          </label>
          <div><label><input type="checkbox" checked={effect().animated} disabled={props.disabled}
            onChange={e=>patch({animated:e.currentTarget.checked})}/> {label('motion')}</label>
            <div class={css.note}>{label('reduced')}</div>
          </div>
          <button type="button" class="btn btn--ghost" disabled={props.disabled}
            onClick={()=>props.onChange(examples[effect().style])}>{label('reset')}</button>
        </div>
      }</Show>
    </div>
    <Show when={props.value}>{effect=><details>
      <summary>{label('css')}</summary>
      <pre class={css.code} dir="ltr">background-image: {backgroundGradient(effect())};{'\n'}opacity: {effect().opacity / 100};</pre>
    </details>}</Show>
  </AdminSubsection>;
}
