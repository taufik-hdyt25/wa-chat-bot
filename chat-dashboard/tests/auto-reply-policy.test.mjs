import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAiConfig,canAutoReply} from '../src/lib/auto-reply-policy.ts';

test('general auto reply defaults OFF and accepts only explicit true',()=>{
 for(const value of [undefined,null,{},[],{autoReplyEnabled:'true'},{autoReplyEnabled:1},{autoReplyEnabled:false}])assert.equal(normalizeAiConfig(value).autoReplyEnabled,false);
 assert.equal(normalizeAiConfig({autoReplyEnabled:true}).autoReplyEnabled,true);
});
test('general ON alone never enables contacts; explicit per-contact ON is required',()=>{
 const config=normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:'selected',autoReplyContactIds:[]});
 assert.equal(canAutoReply(config,66,'auto_reply'),false);
 assert.equal(canAutoReply(config,66,'auto_reply',false),false);
 assert.equal(canAutoReply(config,66,'auto_reply',true),true);
 assert.equal(canAutoReply(config,66,'manual',true),false);
 assert.equal(canAutoReply({...config,autoReplyEnabled:false},66,'auto_reply',true),false);
});
