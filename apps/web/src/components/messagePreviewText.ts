/** Project untrusted or older cached HTML previews to text inside an inert template.
 * Template contents never load images, styles or embedded documents. */
export function messagePreviewText(value:string|null|undefined):string {
 if(!value)return '';
 let source=value.slice(0,20000);
 if(!/[<&]/.test(source))return source.replace(/\s+/g,' ').trim();
 for(let pass=0;pass<2;pass++){
  const template=document.createElement('template');template.innerHTML=source;
  template.content.querySelectorAll('script,style,head,title,template,noscript,iframe,object,embed').forEach(node=>node.remove());
  template.content.querySelectorAll('br,p,div,li,tr,td,table,blockquote,h1,h2,h3,h4,h5,h6,section,article,hr').forEach(node=>node.append(document.createTextNode(' ')));
  const text=template.content.textContent??'';
  if(text===source){source=text;break;}source=text;
  if(!/<\/?[a-z][^>]*>/i.test(source))break;
 }
 return source.replace(/\s+/g,' ').trim();
}
