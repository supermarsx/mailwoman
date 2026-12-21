import test from 'node:test';
import assert from 'node:assert/strict';
import {renderSearchPage} from './search.mjs';

test('keeps searchable body words separate in table cells, lists, and line breaks',()=>{
 const html='<h2 id="files">Files</h2><table><tr><td>Report</td><td>Weekly</td></tr></table><ul><li>View</li><li>Open<br>message</li></ul>';
 const result=renderSearchPage('',{},{render:()=>html});
 assert.ok(result.includes('<h2 id="files">Files</h2>'));
 assert.match(result.replace(/<[^>]*>/g,''),/Report\s+Weekly\s+View\s+Open\s+message/);
});

test('excludes moved pages and opt-outs after reading their front matter',()=>{
 for(const frontmatter of [{search:false},{redirect:'/destination'}]){
  assert.equal(renderSearchPage('',{},{render(_,env){env.frontmatter=frontmatter;return 'Hidden body';}}),'');
 }
});
