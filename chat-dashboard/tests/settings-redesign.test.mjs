import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../src/app/settings/'+p,import.meta.url),'utf8');
test('mobile settings groups controls into named cards and sticky safe-area save',()=>{
 const source=read('SettingsForm.tsx');for(const id of ['automation-heading','writing-heading','timing-heading','persona-heading'])assert.match(source,new RegExp(id));
 assert.match(source,/data-settings-save/);assert.match(source,/safe-area-inset-bottom/);assert.match(source,/aria-live="polite"/);assert.match(source,/<fieldset disabled=\{pending\}/);
});
test('all saved setting names remain represented',()=>{
 const source=read('SettingsForm.tsx');for(const name of ['autoReplyEnabled','respondToGroups','language','tone','formality','messageLength','emojiUsage','slangUsage','replyDelayMin','replyDelayMax','simulateTyping','typingDelayBefore','persona','customInstructions'])assert.ok(source.includes(`name="${name}"`),name);
});
test('disconnect requires explicit confirmation; status remains websocket-driven',()=>{
 const source=read('ConnectionStatus.tsx');assert.match(source,/window.confirm/);assert.match(source,/useConnectionStatus/);assert.doesNotMatch(source,/setInterval|fetch\(['"]\/api\/status/);
});
