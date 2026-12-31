import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

/** Additive, repeatable migration; never drops existing chat data. */
export async function migrateMessageState(db: PrismaClient) {
  await db.$transaction(async tx => {
    const contact = await tx.$queryRawUnsafe<Array<{ name: string }>>('PRAGMA table_info("Contact")');
    const message = await tx.$queryRawUnsafe<Array<{ name: string }>>('PRAGMA table_info("Message")');
    const changes = [
      ['Contact', contact, 'autoReplyOptIn', 'BOOLEAN NOT NULL DEFAULT false'],
      ['Contact', contact, 'waJid', 'TEXT'],
      ['Contact', contact, 'unreadCount', 'INTEGER NOT NULL DEFAULT 0'],
      ['Contact', contact, 'waMarkedUnread', 'BOOLEAN NOT NULL DEFAULT false'],
      ['Message', message, 'waMessageId', 'TEXT'],
      ['Message', message, 'waJid', 'TEXT'],
      ['Message', message, 'waParticipant', 'TEXT'],
      ['Message', message, 'waStatus', 'INTEGER'],
      ['Message', message, 'isRead', 'BOOLEAN NOT NULL DEFAULT false'],
    ] as const;
    for (const [table, columns, name, sqlType] of changes) {
      if (!columns.some(column => column.name === name)) {
        await tx.$executeRawUnsafe(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${sqlType}`);
      }
    }
    await tx.$executeRawUnsafe('CREATE UNIQUE INDEX IF NOT EXISTS "Message_contactId_waMessageId_direction_key" ON "Message"("contactId", "waMessageId", "direction")');
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = new PrismaClient();
  try { await migrateMessageState(db); console.log('Message state migration applied.'); }
  finally { await db.$disconnect(); }
}
