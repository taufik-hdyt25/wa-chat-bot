import 'server-only';
import { readFileSync, writeFileSync, renameSync, existsSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { normalizeAiConfig, type AiConfig } from './auto-reply-policy';

const path = '/app/prisma/ai-config.json';
export function readAiConfig(): AiConfig {
  try { return normalizeAiConfig(JSON.parse(readFileSync(path, 'utf8'))); }
  catch { return normalizeAiConfig(null); }
}
export function writeAiConfig(value: unknown) {
  const next = normalizeAiConfig(value);
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(next, null, 2), { mode: 0o600 });
    renameSync(temporary, path);
  } finally { if (existsSync(temporary)) unlinkSync(temporary); }
  return next;
}
