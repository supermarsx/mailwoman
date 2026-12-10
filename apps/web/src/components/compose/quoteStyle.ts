export const QUOTE_STYLES = ['classic', 'outlook', 'gmail', 'apple-mail', 'thunderbird'] as const;
export type QuoteStyle = typeof QUOTE_STYLES[number];

export function isQuoteStyle(value: unknown): value is QuoteStyle {
  return QUOTE_STYLES.some(style => style === value);
}
