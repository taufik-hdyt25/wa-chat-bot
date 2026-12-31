import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { database } from './state-fixture.mjs';
import { registerChatActions } from '../dist/chat-actions.js';

const secret='test-dashboard-key';
async function api(t,db,sock) {
 const app=express();app.use(express.json());const events=[];registerChatActions(app,db,()=>sock,e=>events.push(e),secret);
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 t.after(()=>new Promise(r=>server.close(r)));
 return {events,request:(path,method='POST',authenticated=true,payload)=>fetch(`http://127.0.0.1:${server.address().port}/dashboard/chats/${path}`,{method,headers:{'Content-Type':'application/json',...(authenticated?{'x-dashboard-key':secret}:{})},...(payload===undefined?{}:{body:JSON.stringify(payload)})})};
}
async function incoming(db){
 const c=await db.contact.create({data:{phoneNumber:'6281234567890',unreadCount:1,relationship:'preserve'}});
 const m=await db.message.create({data:{contactId:c.id,direction:'incoming',message:'new',waMessageId:'incoming-id',waJid:'6281234567890@s.whatsapp.net'}});
 return {c,m};
}

test('chat mutation requires authentication and validates contact IDs',async t=>{
 const db=await database(t);const{c}=await incoming(db);const{request}=await api(t,db,null);
 assert.equal((await request(String(c.id),'DELETE',false)).status,401);
 assert.equal((await request('-1','DELETE')).status,400);
 assert.equal(await db.message.count(),1);
});

test('delete removes only selected local history and drafts, preserving contact, AI memory and other chats',async t=>{
 const db=await database(t);const{c,m}=await incoming(db);
 await db.aIDraft.create({data:{contactId:c.id,incomingMessageId:m.id,draft:'draft'}});
 await db.conversation.create({data:{contactId:c.id,summary:'summary'}});
 await db.memory.create({data:{contactId:c.id,content:'keep'}});
 const other=await db.contact.create({data:{phoneNumber:'6281111111111'}});
 await db.message.create({data:{contactId:other.id,direction:'incoming',message:'other'}});
 const{request,events}=await api(t,db,null);
 assert.equal((await request(String(c.id),'DELETE')).status,200);
 assert.equal(await db.message.count({where:{contactId:c.id}}),0);assert.equal(await db.aIDraft.count(),0);
 assert.equal(await db.conversation.count(),0);assert.equal(await db.memory.count(),1);
 assert.equal(await db.message.count({where:{contactId:other.id}}),1);
 const kept=await db.contact.findUniqueOrThrow({where:{id:c.id}});assert.equal(kept.relationship,'preserve');assert.equal(kept.unreadCount,1);
 assert.deepEqual(events,[{type:'chat',contactId:c.id}]);
});

test('opening a chat sends real WA keys and chat markRead before clearing unread, without faking outgoing read receipts',async t=>{
 const db=await database(t);const{c,m}=await incoming(db);
 await db.message.create({data:{contactId:c.id,direction:'outgoing',message:'sent',waStatus:2}});
 const calls=[];const sock={readMessages:async keys=>calls.push(['receipts',keys]),chatModify:async(...args)=>calls.push(['chat',...args])};
 const{request}=await api(t,db,sock);assert.equal((await request(`${c.id}/read`)).status,200);
 assert.equal(calls[0][1][0].id,'incoming-id');assert.equal(calls[0][1][0].fromMe,false);
 assert.equal(calls[1][1].markRead,true);assert.equal(calls[1][2],'6281234567890@s.whatsapp.net');
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).unreadCount,0);
 assert.equal((await db.message.findUniqueOrThrow({where:{id:m.id}})).isRead,true);
 assert.equal((await db.message.findFirstOrThrow({where:{direction:'outgoing'}})).waStatus,2);
});

test('failed or offline WhatsApp calls never falsely clear unread state',async t=>{
 const db=await database(t);const{c,m}=await incoming(db);
 const failed=await api(t,db,{readMessages:async()=>{throw Error('offline');}});
 assert.equal((await failed.request(`${c.id}/read`)).status,502);
 const offline=await api(t,db,null);assert.equal((await offline.request(`${c.id}/read`)).status,503);
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).unreadCount,1);
 assert.equal((await db.message.findUniqueOrThrow({where:{id:m.id}})).isRead,false);
});

test('new messages arriving during read remain unread',async t=>{
 const db=await database(t);const{c}=await incoming(db);
 let newer;
 const sock={readMessages:async()=>{
   newer=await db.message.create({data:{contactId:c.id,direction:'incoming',message:'later',waMessageId:'later'}});
   await db.contact.update({where:{id:c.id},data:{unreadCount:{increment:1}}});
 },chatModify:async()=>{}};
 const{request}=await api(t,db,sock);assert.equal((await request(`${c.id}/read`)).status,200);
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).unreadCount,1);
 assert.equal((await db.message.findUniqueOrThrow({where:{id:newer.id}})).isRead,false);
});

test('legacy rows without WhatsApp keys are not claimed to have synced read state',async t=>{
 const db=await database(t);const{c}=await incoming(db);await db.message.updateMany({data:{waMessageId:null}});
 const{request}=await api(t,db,{});assert.equal((await request(`${c.id}/read`)).status,409);
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).unreadCount,1);
});

test('contact auto reply toggle changes only its mode and broadcasts the contact change',async t=>{
 const db=await database(t);const{c}=await incoming(db);const{request,events}=await api(t,db,null);
 assert.equal((await request(`${c.id}/auto-reply`,'POST',true,{enabled:false})).status,200);
 let row=await db.contact.findUniqueOrThrow({where:{id:c.id}});assert.equal(row.aiMode,'manual');assert.equal(row.autoReplyOptIn,false);assert.equal(row.relationship,'preserve');assert.equal(row.unreadCount,1);
 assert.equal((await request(`${c.id}/auto-reply`,'POST',true,{enabled:true})).status,200);
 row=await db.contact.findUniqueOrThrow({where:{id:c.id}});assert.equal(row.aiMode,'auto_reply');assert.equal(row.autoReplyOptIn,true);
 assert.equal(events.length,2);assert.deepEqual(events[0],{type:'chat',contactId:c.id});
});

test('contact toggle rejects unauthenticated requests and non-boolean values',async t=>{
 const db=await database(t);const{c}=await incoming(db);const{request}=await api(t,db,null);
 assert.equal((await request(`${c.id}/auto-reply`,'POST',false,{enabled:false})).status,401);
 for(const enabled of ['true',1,null])assert.equal((await request(`${c.id}/auto-reply`,'POST',true,{enabled})).status,400);
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).aiMode,'manual');
 assert.equal((await db.contact.findUniqueOrThrow({where:{id:c.id}})).autoReplyOptIn,false);
});

test('global config refresh requires authentication and invalidates all realtime subscribers',async t=>{
 const db=await database(t);const{request,events}=await api(t,db,null);
 assert.equal((await request('config-refresh','POST',false)).status,401);assert.deepEqual(events,[]);
 assert.equal((await request('config-refresh')).status,200);assert.deepEqual(events,[{type:'reset'}]);
});
