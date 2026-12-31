import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('connection settings uses scoped WebSocket instead of status GET polling',()=>{
 const component=readFileSync(new URL('../src/app/settings/ConnectionStatus.tsx',import.meta.url),'utf8');
 const hook=readFileSync(new URL('../src/app/settings/useConnectionStatus.ts',import.meta.url),'utf8');
 assert.match(component,/useConnectionStatus/);
 assert.doesNotMatch(component+hook,/setInterval|fetch\(["']\/api\/status/);
 assert.match(hook,/new WebSocket/);assert.match(hook,/scope: 'connection'/);
 assert.match(hook,/socket\?\.close\(\)/);assert.match(hook,/clearTimeout\(timer\)/);
});
