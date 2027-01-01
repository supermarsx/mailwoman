/** Match a whole sidebar label with only its optional count or unread / total badge. */
export function sidebarName(name: string): RegExp {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('^' + literal + '(?: \\d+(?: / \\d+)?)?$');
}
