import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { attachRealtime, verifyTicket } from '../src/realtime.ts';
const secret='test-connection-secret';
function ticket(id,scope){const body=Buffer.from(JSON.stringify({contactId:id,scope,exp:Math.floor(Date.now()/1000)+60})).toString('base64url');return body+'.'+createHmac('sha256',secret).update(body).digest('base64url');}

test('connection scope requires a signed explicit connection ticket',()=>{
 assert.equal(verifyTicket(ticket(-1,'connection'),secret),-1);
 for(const scope of [undefined,'inbox','contact'])assert.equal(verifyTicket(ticket(-1,scope),secret),null);
});

test('initial status, QR and connection updates only reach connection subscribers',async t=>{
 const server=createServer();const realtime=attachRealtime(server,secret,()=>({connected:true,qr:null}));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{realtime.close();await new Promise(r=>server.close(r));});
 const host='127.0.0.1:'+server.address().port;
 const create=(id,scope)=>new WebSocket(`ws://${host}/ws/contacts`,['wa-contact-v1','ticket.'+ticket(id,scope)],{origin:'http://'+host});
 const inbox=create(0,'inbox');await once(inbox,'message');const inboxEvents=[];inbox.on('message',data=>inboxEvents.push(JSON.parse(data.toString())));
 const connection=create(-1,'connection');const events=[];connection.on('message',data=>events.push(JSON.parse(data.toString())));
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('No snapshot')),2000);const poll=setInterval(()=>{if(events.some(e=>e.type==='connection')){clearTimeout(timeout);clearInterval(poll);resolve();}},10);});
 assert.deepEqual(events.find(e=>e.type==='connection'),{type:'connection',connected:true,qr:null});
 const update=once(connection,'message');realtime.publish({type:'connection',connected:false,qr:'test-qr-only'});assert.deepEqual(JSON.parse((await update)[0].toString()),{type:'connection',connected:false,qr:'test-qr-only'});
 const again=once(connection,'message');realtime.publish({type:'connection',connected:true,qr:null});await again;
 realtime.publish({type:'chat',contactId:66});realtime.publish({type:'reset'});
 await new Promise(r=>setTimeout(r,40));
 assert.ok(!inboxEvents.some(e=>e.type==='connection'),'QR never reaches inbox');
 assert.ok(!events.some(e=>e.type==='chat'||e.type==='reset'),'connection-only subscription receives no chats');
});
