import {createEffect, type JSX} from 'solid-js';
import {backgroundGradient, type BackgroundEffect} from '../backgroundEffect.ts';
import * as css from './backgroundLayer.css.ts';

/** Use CSSOM properties so the sign-in CSP can keep blocking inline stylesheets. */
export function BackgroundLayer(props: {effect: BackgroundEffect}): JSX.Element {
  let layer!: HTMLDivElement;
  createEffect(() => {
    const effect = props.effect;
    const gradient = backgroundGradient(effect);
    layer.style.backgroundImage = gradient ?? 'none';
    layer.style.opacity = gradient ? String(effect.opacity / 100) : '0';
  });
  return <div aria-hidden="true" class={css.clip} data-brand-effect={props.effect.style}>
    <div ref={layer} class={css.layer} data-animated={props.effect.animated === true}/>
  </div>;
}
