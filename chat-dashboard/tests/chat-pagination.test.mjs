import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHAT_PAGE_SIZE,encodeMessageCursor,decodeMessageCursor,mergeMessages,reconcileLatest} from '../src/lib/chat-pagination.ts';
const msg=(id,time='2026-01-01T00:00:00.000Z',waStatus=2)=>({id,timestamp:time,waStatus,message:`Message ${id}`,direction:'outgoing'});

test('cursor keeps a stable timestamp and ID boundary and rejects malformed input',()=>{
 const item=msg(31);assert.deepEqual(decodeMessageCursor(encodeMessageCursor(item)),{id:31,timestamp:item.timestamp});
 for(const cursor of ['', 'x'.repeat(300),'@invalid',Buffer.from('{}').toString('base64url'),Buffer.from(JSON.stringify({id:-1,timestamp:item.timestamp})).toString('base64url'),Buffer.from(JSON.stringify({id:1,timestamp:'bad'})).toString('base64url')])assert.throws(()=>decodeMessageCursor(cursor));
});
test('older pages merge with no duplication, stable tie ordering and updated receipts',()=>{
 const result=mergeMessages([msg(3),msg(1),msg(2)],[msg(3,undefined,4),msg(4)]);
 assert.deepEqual(result.map(m=>m.id),[1,2,3,4]);assert.equal(result[2].waStatus,4);
});
test('realtime latest window preserves already loaded history while updating status and deletes',()=>{
 const old=[msg(1),msg(2),msg(3),msg(4)];
 const result=reconcileLatest(old,[msg(3),msg(4)],[msg(4,undefined,4),msg(5)]);
 assert.deepEqual(result.map(m=>m.id),[1,2,3,4,5]);assert.equal(result.find(m=>m.id===4).waStatus,4);
 const deleted=reconcileLatest(old,[msg(2),msg(3),msg(4)],[msg(2),msg(4)]);
 assert.deepEqual(deleted.map(m=>m.id),[1,2,4]);
 assert.deepEqual(reconcileLatest(old,[msg(3),msg(4)],[]),[]);
});
test('initial query is bounded and old smooth scrolling is not used',()=>{
 assert.equal(CHAT_PAGE_SIZE,30);
 const history=readFileSync(new URL('../src/lib/chat-history.ts',import.meta.url),'utf8');assert.match(history,/take: CHAT_PAGE_SIZE \+ 1/);assert.match(history,/timestamp: 'desc'.*id: 'desc'/);
 const component=readFileSync(new URL('../src/app/contacts/[id]/ChatTimeline.tsx',import.meta.url),'utf8');assert.match(component,/flex-col-reverse/);assert.doesNotMatch(component,/scrollIntoView|behavior: ['"]smooth/);assert.match(component,/before=/);assert.match(component,/controller\.signal\.aborted/);
});
