import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeAiConfig, canAutoReply } from '../dist/ai-policy.js';

test('shipped config has the global auto reply master OFF',()=>{
 const config=JSON.parse(readFileSync(new URL('../prisma/ai-config.json',import.meta.url),'utf8'));
 assert.equal(config.autoReplyEnabled,false);
});

test('auto reply fails closed by default and rejects truthy non-booleans',()=>{
 for(const value of [undefined,null,{},[],{autoReplyEnabled:'true'},{autoReplyEnabled:1},{autoReplyEnabled:false}]) {
  const config=normalizeAiConfig(value);assert.equal(config.autoReplyEnabled,false);
  assert.equal(canAutoReply(config,1,'auto_reply'),false);
 }
});
test('explicit global enable still respects contact mode and target list',()=>{
 const config=normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:'selected',autoReplyContactIds:[2,'2',-1,'bad']});
 assert.deepEqual(config.autoReplyContactIds,[2]);
 assert.equal(canAutoReply(config,2,'auto_reply'),true);assert.equal(canAutoReply(config,2,'suggest_reply'),true);
 assert.equal(canAutoReply(config,1,'auto_reply'),false);assert.equal(canAutoReply(config,2,'manual'),false);
});
test('a delayed reply is blocked when master, contact or target changes before send',()=>{
 const initial=normalizeAiConfig({autoReplyEnabled:true});assert.equal(canAutoReply(initial,1,'auto_reply'),true);
 assert.equal(canAutoReply(normalizeAiConfig({...initial,autoReplyEnabled:false}),1,'auto_reply'),false);
 assert.equal(canAutoReply(initial,1,'manual'),false);
 assert.equal(canAutoReply(normalizeAiConfig({...initial,autoReplyScope:'selected',autoReplyContactIds:[]}),1,'auto_reply'),false);
});
