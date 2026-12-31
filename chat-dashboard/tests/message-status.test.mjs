import test from 'node:test';
import assert from 'node:assert/strict';
import { messageStatus } from '../src/lib/message-status.ts';

test('only WhatsApp read/played receipts display read state',()=>{
 for(const status of [null,0,1,2,3,99])assert.notEqual(messageStatus(status).kind,'read');
 for(const status of [4,5])assert.equal(messageStatus(status).kind,'read');
});
test('pending, sent, delivered, failure and unknown have distinct accessible meanings',()=>{
 assert.equal(messageStatus(null).kind,'unknown');assert.equal(messageStatus(0).kind,'failed');
 assert.equal(messageStatus(1).kind,'pending');assert.equal(messageStatus(2).kind,'sent');
 assert.equal(messageStatus(3).kind,'delivered');assert.match(messageStatus(4).label,/WhatsApp/);
});
