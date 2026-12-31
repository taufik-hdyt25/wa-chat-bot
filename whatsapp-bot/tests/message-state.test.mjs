import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { database } from './state-fixture.mjs';
import { migrateMessageState } from '../dist/migrate-message-state.js';
import { WhatsAppMessageState, nextReceiptStatus } from '../dist/message-state.js';

const phone = '6281234567890';
const jid = phone+'@s.whatsapp.net';
const socket = () => ({ signalRepository: { lidMapping: { getPNForLID: async () => jid } }, ev: new EventEmitter() });

test('additive migration is repeatable and preserves old messages without inventing receipts', async t => {
  const db = await database(t, async p => {
    await p.$executeRawUnsafe(`INSERT INTO Contact (id,phoneNumber) VALUES (1,'${phone}')`);
    await p.$executeRawUnsafe("INSERT INTO Message (contactId,direction,message) VALUES (1,'outgoing','legacy')");
  });
  await migrateMessageState(db);
  const row = await db.message.findFirstOrThrow();
  assert.equal(row.message,'legacy');assert.equal(row.waStatus,null);assert.equal(row.waMessageId,null);
  assert.equal((await db.contact.findFirstOrThrow()).unreadCount,0);
});

test('migration defaults old and future contacts OFF without resetting explicit opt-ins on restart', async t=>{
 const db=await database(t,async p=>{
  await p.$executeRawUnsafe("INSERT INTO Contact (id,phoneNumber,aiMode) VALUES (1,'6281000000001','auto_reply')");
 });
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:1}})).autoReplyOptIn,false);
 const fresh=await db.contact.create({data:{phoneNumber:'6281000000002'}});
 assert.equal(fresh.autoReplyOptIn,false);assert.equal(fresh.aiMode,'manual');
 await db.contact.update({where:{id:1},data:{autoReplyOptIn:true}});
 await migrateMessageState(db);
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:1}})).autoReplyOptIn,true);
});

test('receipt state is monotonic; late delivered/error never turns a read message unread', () => {
  assert.equal(nextReceiptStatus(4,2),4);assert.equal(nextReceiptStatus(4,0),4);
  assert.equal(nextReceiptStatus(1,0),0);assert.equal(nextReceiptStatus(null,3),3);
  assert.equal(nextReceiptStatus(2,99),2);
});

test('real WA keys are saved once and receipts update only the correct contact', async t => {
  const db=await database(t);const a=await db.contact.create({data:{phoneNumber:phone}});
  const b=await db.contact.create({data:{phoneNumber:'6281111111111'}});
  const events=[];const state=new WhatsAppMessageState(db,e=>events.push(e));const sock=socket();
  await state.saveOutgoing(a.id,'test',{key:{id:'same-id'},status:1},jid);
  await state.saveOutgoing(a.id,'test',{key:{id:'same-id'},status:1},jid);
  await state.saveOutgoing(b.id,'other',{key:{id:'same-id'},status:1},'6281111111111@s.whatsapp.net');
  const incoming=await db.message.create({data:{contactId:a.id,direction:'incoming',message:'same ID from peer',waMessageId:'same-id',waStatus:2}});
  await state.receipt(sock,{id:'same-id',remoteJid:jid,fromMe:true},3);
  await state.receipt(sock,{id:'same-id',remoteJid:jid,fromMe:true},4);
  await state.receipt(sock,{id:'same-id',remoteJid:jid,fromMe:true},2);
  assert.equal(await db.message.count(),3);
  assert.equal((await db.message.findUniqueOrThrow({where:{id:incoming.id}})).waStatus,2);
  assert.equal((await db.message.findFirstOrThrow({where:{contactId:a.id,direction:'outgoing'}})).waStatus,4);
  assert.equal((await db.message.findFirstOrThrow({where:{contactId:b.id}})).waStatus,1);
  assert.ok(events.some(e=>e.type==='chat'&&e.contactId===a.id));
});

test('early receipt before database insert is retained and scoped to its address', async t => {
  const db=await database(t);const a=await db.contact.create({data:{phoneNumber:phone}});
  const b=await db.contact.create({data:{phoneNumber:'6281111111111'}});
  const state=new WhatsAppMessageState(db,()=>{});
  await state.receipt(socket(),{id:'early',remoteJid:jid,fromMe:true},4);
  await state.saveOutgoing(a.id,'hello',{key:{id:'early'}},jid);
  await state.saveOutgoing(b.id,'other',{key:{id:'early'}},'6281111111111@s.whatsapp.net');
  assert.equal((await db.message.findFirstOrThrow({where:{contactId:a.id}})).waStatus,4);
  assert.equal((await db.message.findFirstOrThrow({where:{contactId:b.id}})).waStatus,1);
});

test('WhatsApp unread snapshots, deltas, mark-unread and mobile reads synchronize correctly', async t => {
  const db=await database(t);const c=await db.contact.create({data:{phoneNumber:phone}});
  const incoming=await db.message.create({data:{contactId:c.id,direction:'incoming',message:'new',waMessageId:'in'}});
  const state=new WhatsAppMessageState(db,()=>{});const sock=socket();
  await state.chatUnread(sock,{id:jid,unreadCount:3},true);
  await state.chatUnread(sock,{id:jid,unreadCount:1});
  assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).unreadCount,4);
  await state.chatUnread(sock,{id:jid,unreadCount:-1});
  assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).waMarkedUnread,true);
  await state.chatUnread(sock,{id:jid,unreadCount:0});
  const after=await db.contact.findUniqueOrThrow({where:{id:c.id}});
  assert.equal(after.unreadCount,0);assert.equal(after.waMarkedUnread,false);
  assert.equal((await db.message.findUniqueOrThrow({where:{id:incoming.id}})).isRead,true);
});

test('participant read receipt does not falsely mark the entire group read', async t => {
  const db=await database(t);const group='123456789012345678@g.us';const c=await db.contact.create({data:{phoneNumber:group}});
  const state=new WhatsAppMessageState(db,()=>{});const sock=socket();state.bind(sock,()=>true);
  await state.saveOutgoing(c.id,'group',{key:{id:'group-id'},status:2},group);
  sock.ev.emit('message-receipt.update',[{key:{id:'group-id',remoteJid:group,fromMe:true},receipt:{readTimestamp:123}}]);
  await new Promise(r=>setTimeout(r,40));
  assert.equal((await db.message.findFirstOrThrow()).waStatus,2);
});
