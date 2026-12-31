import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groupContacts,contactTitle,displayContactNumber} from '../src/lib/contact-directory.ts';
const c=(id,name,phoneNumber='6281234567890')=>({id,name,phoneNumber,profilePictureUrl:null});
test('directory groups all contacts alphabetically without depending on chat activity',()=>{
 const groups=groupContacts([c(1,'Zaki'),c(2,'Budi'),c(3,'andi'),c(4,null),c(5,'Ayu')],'');
 assert.deepEqual(groups.map(([key])=>key),['A','B','Z','#']);
 assert.deepEqual(groups[0][1].map(x=>x.name),['andi','Ayu']);
 assert.equal(groups.reduce((n,[,rows])=>n+rows.length,0),5);
});
test('search matches names and numbers, trims whitespace, and handles empty results',()=>{
 const contacts=[c(1,'Taufik','6281111111111'),c(2,'Budi','6282222222222')];
 assert.equal(groupContacts(contacts,' TAUFIK ')[0][1][0].id,1);
 assert.equal(groupContacts(contacts,'82222')[0][1][0].id,2);
 assert.deepEqual(groupContacts(contacts,'not found'),[]);assert.deepEqual(groupContacts([],''),[]);
});
test('unnamed contacts have a readable number while preserving contact identity',()=>{
 const item=c(9,' ','6281234567890@s.whatsapp.net');assert.equal(contactTitle(item),'6281234567890');assert.equal(displayContactNumber(item.phoneNumber),'6281234567890');assert.equal(item.phoneNumber,'6281234567890@s.whatsapp.net');
});
test('contacts page does not load messages or render chat previews and tabs',()=>{
 const page=readFileSync(new URL('../src/app/contacts/page.tsx',import.meta.url),'utf8');
 const client=readFileSync(new URL('../src/app/contacts/ContactListClient.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(page,/messages:|_count:|Broadcast/);
 assert.doesNotMatch(client,/recentContacts|activeTab|Chat Terbaru|Total Messages|contact\.messages/);
 assert.match(page,/<AddContactModal/);assert.match(page,/<SyncContactsButton/);
});
