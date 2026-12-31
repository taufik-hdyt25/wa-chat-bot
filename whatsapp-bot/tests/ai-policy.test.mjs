import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeAiConfig,canAutoReply} from '../dist/ai-policy.js';

test('shipped general config remains OFF',()=>{
 assert.equal(JSON.parse(readFileSync(new URL('../prisma/ai-config.json',import.meta.url),'utf8')).autoReplyEnabled,false);
});
test('global ON never grants opt-in to a contact, including legacy auto_reply modes',()=>{
 for(const scope of ['all','selected']){
  const config=normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:scope,autoReplyContactIds:[66]});
  for(const mode of ['auto_reply','suggest_reply','manual']){
   assert.equal(canAutoReply(config,66,mode),false);
   assert.equal(canAutoReply(config,66,mode,false),false);
  }
 }
});
test('only explicit contact ON and general ON permits a reply, old target lists have no authority',()=>{
 const config=normalizeAiConfig({autoReplyEnabled:true,autoReplyScope:'selected',autoReplyContactIds:[]});
 assert.equal(canAutoReply(config,66,'auto_reply',true),true);
 assert.equal(canAutoReply(config,66,'suggest_reply',true),true);
 assert.equal(canAutoReply(config,66,'manual',true),false);
 assert.equal(canAutoReply({...config,autoReplyEnabled:false},66,'auto_reply',true),false);
});
test('invalid config fails closed; disabling master/contact before send cancels delayed reply',()=>{
 for(const value of [null,undefined,{},[],{autoReplyEnabled:'true'},{autoReplyEnabled:1}])assert.equal(canAutoReply(normalizeAiConfig(value),1,'auto_reply',true),false);
 const config=normalizeAiConfig({autoReplyEnabled:true});
 assert.equal(canAutoReply(config,1,'auto_reply',true),true);
 assert.equal(canAutoReply(config,1,'auto_reply',false),false);
 assert.equal(canAutoReply({...config,autoReplyEnabled:false},1,'auto_reply',true),false);
});
