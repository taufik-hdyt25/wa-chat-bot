import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { migrateMessageState } from '../dist/migrate-message-state.js';

export async function database(t, beforeMigration) {
  const directory = await mkdtemp(join(tmpdir(), 'wa-state-test-'));
  const db = new PrismaClient({ datasources: { db: { url: `file:${directory}/test.db` } } });
  t.after(async () => { await db.$disconnect(); await rm(directory, { recursive: true, force: true }); });
  for (const sql of [
    `CREATE TABLE "Contact" (id INTEGER PRIMARY KEY AUTOINCREMENT, phoneNumber TEXT NOT NULL UNIQUE, name TEXT, profilePictureUrl TEXT, relationship TEXT, aiMode TEXT NOT NULL DEFAULT 'auto_reply', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE "Message" (id INTEGER PRIMARY KEY AUTOINCREMENT, contactId INTEGER NOT NULL REFERENCES Contact(id), direction TEXT NOT NULL, message TEXT NOT NULL, timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE "AIDraft" (id INTEGER PRIMARY KEY AUTOINCREMENT, contactId INTEGER NOT NULL REFERENCES Contact(id), incomingMessageId INTEGER NOT NULL REFERENCES Message(id), draft TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE "Conversation" (id INTEGER PRIMARY KEY AUTOINCREMENT, contactId INTEGER NOT NULL REFERENCES Contact(id), summary TEXT NOT NULL, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE "Memory" (id INTEGER PRIMARY KEY AUTOINCREMENT, contactId INTEGER NOT NULL REFERENCES Contact(id), content TEXT NOT NULL, importance TEXT, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  ]) await db.$executeRawUnsafe(sql);
  if (beforeMigration) await beforeMigration(db);
  await migrateMessageState(db);
  return db;
}
