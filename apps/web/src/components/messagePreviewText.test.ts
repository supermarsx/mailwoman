import {expect,it} from 'vitest';
import {messagePreviewText} from './messagePreviewText.ts';
it.each([
 [null,''],['  ordinary  text  ','ordinary text'],['Prices < 10 & quantity > 2','Prices < 10 & quantity > 2'],
 ['<p>Hello <strong>world</strong></p><p>Next<br>line</p>','Hello world Next line'],
 ['<style>.x{color:red}</style><script>evil()</script><div>Actual text</div>','Actual text'],
 ['&lt;p&gt;Hello &amp;amp; goodbye&lt;/p&gt;','Hello & goodbye'],
 ['<img src="https://private.invalid/image" alt="image"><iframe src="https://private.invalid/frame"></iframe>Body','Body'],
 ['<div hidden>preheader</div><p>Message</p><!--comment-->','preheader Message'],
])('renders %j as message text',(input,expected)=>expect(messagePreviewText(input)).toBe(expected));
