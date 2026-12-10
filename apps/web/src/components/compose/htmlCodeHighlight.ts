type HtmlTokenKind = 'text' | 'tag' | 'attribute' | 'value' | 'comment' | 'entity';
export type HtmlCodeToken = {kind: HtmlTokenKind; text: string};

/** Tokenize for display only. Incomplete markup is normal while editing. */
export function highlightHtmlSource(source: string): HtmlCodeToken[] | undefined {
  if (source.length > 196_608) return undefined;
  const tokens: HtmlCodeToken[] = [];
  const markup = /<!--[\s\S]*?(?:-->|$)|<![a-z][^<>]*(?:>|$)|<\/?[a-z][\w:-]*|&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/gi;
  const attribute = /\s+|\/?>|=|"[^"]*(?:"|$)|'[^']*(?:'|$)|[^\s"'<>/=]+|[^\s<]/gy;
  let end = 0;
  function add(kind: HtmlTokenKind, text: string) {
    if (text) tokens.push({kind, text});
  }
  for (let match = markup.exec(source); match; match = markup.exec(source)) {
    if (tokens.length > 12_000) return undefined;
    add('text', source.slice(end, match.index));
    const opening = match[0];
    end = markup.lastIndex;
    if (opening.startsWith('<!--')) {
      add('comment', opening);
      continue;
    }
    if (opening.startsWith('&')) {
      add('entity', opening);
      continue;
    }
    add('tag', opening);
    if (opening.startsWith('<!')) continue;
    attribute.lastIndex = end;
    let expectingValue = false;
    for (let part = attribute.exec(source); part; part = attribute.exec(source)) {
      if (tokens.length > 12_000) return undefined;
      const text = part[0];
      end = attribute.lastIndex;
      if (text === '>' || text === '/>') {
        add('tag', text);
        break;
      }
      if (text.trim() === '' || text === '=') {
        add('text', text);
        if (text === '=') expectingValue = true;
      } else {
        add(expectingValue || text.startsWith('"') || text.startsWith("'") ? 'value' : 'attribute', text);
        expectingValue = false;
      }
    }
    markup.lastIndex = end;
  }
  add('text', source.slice(end));
  return tokens;
}
