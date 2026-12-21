// VitePress strips tags before tokenization. Keep adjacent cells and blocks
// separate so the last and first words do not become one unsearchable token.
export function renderSearchPage(source,env,md){
 const html=md.render(source,env);
 if(env.frontmatter?.search===false||env.frontmatter?.redirect)return '';
 return html.replace(/<\/(?:td|th|tr|li|p|div|pre|dt|dd)>|<br\s*\/?>/gi,'$& ');
}
