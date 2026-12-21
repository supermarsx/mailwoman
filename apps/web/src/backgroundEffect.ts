export const styles = ['linear', 'radial', 'lights', 'aurora'] as const;
export type BackgroundStyle = typeof styles[number];
export interface BackgroundEffect {
  style: BackgroundStyle;
  colors: [string, string, string];
  angle: number;
  opacity: number;
  animated: boolean;
}

export function validColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

/** Only format known shapes and opaque hex colors, including on a cached public config. */
export function backgroundGradient(effect?: BackgroundEffect | null): string | undefined {
  if (!effect || !Array.isArray(effect.colors) || effect.colors.length !== 3 ||
      !Number.isInteger(effect.angle) || effect.angle < 0 || effect.angle > 360 ||
      !Number.isInteger(effect.opacity) || effect.opacity < 0 || effect.opacity > 100 ||
      typeof effect.animated !== 'boolean') return;
  const [a,b,c] = effect.colors;
  if (!validColor(a) || !validColor(b) || !validColor(c)) return;
  const degrees = effect.angle;
  const x = Math.round(50 + 34 * Math.sin(degrees * Math.PI / 180));
  const y = Math.round(50 - 34 * Math.cos(degrees * Math.PI / 180));
  switch (effect.style) {
    case 'linear': return `linear-gradient(${degrees}deg, ${a}, ${b} 52%, ${c})`;
    case 'radial': return `radial-gradient(ellipse farthest-corner at ${x}% ${y}%, ${a}, ${b} 46%, ${c})`;
    case 'lights': return [
      `radial-gradient(ellipse 52% 72% at ${x}% ${y}%, ${a}e6, transparent 100%)`,
      `radial-gradient(ellipse 60% 75% at ${100-x}% ${100-y}%, ${b}e6, transparent 100%)`,
      `linear-gradient(${degrees}deg, ${c}, ${c})`,
    ].join(', ');
    case 'aurora': return [
      `radial-gradient(ellipse 72% 54% at ${x}% ${y}%, ${a}bd, transparent 85%)`,
      `linear-gradient(${degrees}deg, ${c} 4%, ${b} 36%, ${a} 49%, ${b} 53%, ${c} 82%)`,
    ].join(', ');
  }
}
