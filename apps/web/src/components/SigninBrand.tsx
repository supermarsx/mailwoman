import { BackgroundLayer } from './BackgroundLayer.tsx';
import { createSignal, Show, type JSX } from 'solid-js';
import type { PublicConfig } from '../api/publicConfig.ts';
import { brandAssetUrl } from '../branding.ts';
import * as css from './signinBrand.css.ts';

type Props = { config: PublicConfig | null | undefined };

export function SigninBrandMark(props: Props): JSX.Element {
  const [unavailable, setUnavailable] = createSignal<ReadonlySet<string>>(new Set());
  const logo = () => brandAssetUrl(props.config?.logoUrl);
  const icon = () => brandAssetUrl(props.config?.faviconUrl);
  const url = () => [logo(), icon()]
    .find((asset): asset is string => !!asset && !unavailable().has(asset));

  return <Show when={url()} keyed>{src =>
    <img src={src} alt="" class={src === logo() ? css.logo : css.icon} data-signin-brand-mark
      data-custom-signin-brand
      onError={() => setUnavailable(previous => new Set(previous).add(src))} />
  }</Show>;
}

export function SigninBrandBackground(props: Props): JSX.Element {
  return <>
  <Show when={brandAssetUrl(props.config?.loginBackgroundUrl)}>{url =>
    <img src={url()} alt="" aria-hidden="true" class={css.backdrop} />
  }</Show>
  <Show when={props.config?.loginBackgroundEffect}>{effect => <BackgroundLayer effect={effect()}/>}</Show>
  </>;
}
