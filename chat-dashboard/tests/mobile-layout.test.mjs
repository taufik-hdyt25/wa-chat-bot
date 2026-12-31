import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('mobile baseline prevents iOS focus zoom without clipping page overflow',()=>{
 const css=read('app/globals.css');assert.match(css,/font-size: 1rem !important/);assert.match(css,/100dvh/);assert.match(css,/min-height: 44px/);assert.doesNotMatch(css,/overflow-x:\s*hidden/);
});
test('dialogs scroll inside dynamic viewport and reserve space for close button',()=>{
 const source=read('components/ui/dialog.tsx');assert.match(source,/max-h-\[calc\(100dvh-2rem\)\]/);assert.match(source,/overflow-y-auto/);assert.match(source,/pr-9/);
});
test('connection card stacks on mobile and QR scales within available width',()=>{
 const source=read('app/settings/ConnectionStatus.tsx');assert.match(source,/flex flex-col gap-2 sm:flex-row/);assert.match(source,/width: '100%', height: 'auto'/);
});
