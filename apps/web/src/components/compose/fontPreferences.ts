import { NOTO_SANS_LIGHT_STACK, normalizeComposerFont } from './fontCatalog.ts';

export const COMPOSE_FONT_PROFILES = {
  new: 'compose.layout.defaultFont',
  reply: 'compose.layout.replyFont',
  plain: 'compose.layout.plainTextFont',
} as const;

export const FONT_STYLES = ['regular', 'light', 'bold', 'italic', 'bold-italic', 'light-italic'] as const;
export type FontStyle = typeof FONT_STYLES[number];
export const FONT_SIZE_MIN = 8;
export const FONT_SIZE_MAX = 128;

export interface LayoutFont {
  family?: string | undefined;
  size?: number | undefined;
  color?: string | undefined;
  style?: FontStyle | undefined;
}

export interface DefaultFontOptions {
  defaultFont?: (() => LayoutFont | undefined) | undefined;
  saveFont?: ((value: string) => Promise<unknown>) | undefined;
  canSaveFont?: (() => boolean) | undefined;
}

export function sanitizeFont(value: unknown): LayoutFont {
  if (!value || typeof value !== 'object') return {};
  const { family, size, color, style } = value as Record<string, unknown>;
  const out: LayoutFont = {};
  if (typeof family === 'string' && /^[A-Za-z0-9 ,'"-]{1,160}$/.test(family) && family.trim()) {
    out.family = normalizeComposerFont(family) ?? family.trim();
  }
  if (typeof size === 'number' && size >= FONT_SIZE_MIN && size <= FONT_SIZE_MAX) out.size = Math.round(size);
  if (typeof color === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)) out.color = color.toLowerCase();
  if (FONT_STYLES.some(value => value === style)) out.style = style as FontStyle;
  return out;
}

export function encodeFont(font: LayoutFont): string {
  const { family, size, color, style } = sanitizeFont(font);
  const legacy = `${family ?? ''}|${size ?? ''}|${color ?? ''}`;
  return style ? `${legacy}|${style}` : legacy;
}

export function decodeFont(value: unknown): LayoutFont {
  if (typeof value !== 'string') return {};
  const [family, size, color, style, extra] = value.split('|');
  if (extra !== undefined) return {};
  return sanitizeFont({ family, size: size && /^\d+$/.test(size) ? Number(size) : undefined, color, style });
}

export function fontCss(value: LayoutFont): Record<string, string> {
  const font = sanitizeFont(value);
  const css: Record<string, string> = {};
  if (font.family) css['font-family'] = font.family;
  if (font.size) css['font-size'] = `${font.size}px`;
  if (font.color) css.color = font.color;
  const style = font.style;
  if (style) {
    css['font-weight'] = style.startsWith('bold') ? '700' : style.startsWith('light') ? '300' : '400';
    css['font-style'] = style.endsWith('italic') ? 'italic' : 'normal';
  } else if (font.family === NOTO_SANS_LIGHT_STACK) {
    css['font-weight'] = '300';
  }
  return css;
}
