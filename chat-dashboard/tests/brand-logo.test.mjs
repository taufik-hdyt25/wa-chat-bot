import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));

test('brand asset is a small square PNG and favicon has 16/32/48 sizes',()=>{
 const png=read('public/logo.png');assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);assert.ok(png.length<100000);
 const ico=read('src/app/favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);assert.deepEqual([ico[6],ico[22],ico[38]],[16,32,48]);
});
test('header and login use the same accessible brand logo',()=>{
 const header=read('src/components/AppHeader.tsx').toString();const login=read('src/app/login/page.tsx').toString();const brand=read('src/components/BrandLogo.tsx').toString();
 assert.match(header,/<BrandLogo/);assert.match(login,/<BrandLogo/);assert.match(brand,/alt="Logo TH Bot"/);assert.match(brand,/\/logo\.png\?v=/);assert.doesNotMatch(header,/>TH<\/Link>/);
});
