import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAiConfig, canAutoReply } from '../src/lib/auto-reply-policy.ts';

test('general auto reply defaults OFF and accepts only explicit boolean true',()=>{
 for(const value of [undefined,null,{},[],{autoReplyEnabled:'true'},{autoReplyEnabled:1},{autoReplyEnabled:false}]) {
  assert.equal(normalizeAiConfig(value).autoReplyEnabled,false);
 }
 assert.equal(normalizeAiConfig({autoReplyEnabled:true}).autoReplyEnabled,true);
});
test('contact enable cannot bypass the global master or selected-contact scope',()=>{
 assert.equal(canAutoReply(normalizeAiConfig(null),66,'auto_reply'),false);
 assert.equal(canAutoReply(normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:'selected',autoReplyContactIds:[]}),66,'auto_reply'),false);
 assert.equal(canAutoReply(normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:'selected',autoReplyContactIds:[66]}),66,'auto_reply'),true);
 assert.equal(canAutoReply(normalizeAiConfig({autoReplyEnabled:true}),66,'manual'),false);
});
