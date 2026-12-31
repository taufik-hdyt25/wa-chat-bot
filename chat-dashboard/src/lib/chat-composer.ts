export function normalizeChatPhone(value: unknown): string {
  if (typeof value !== 'string' || value.length > 40 || !/^[+\d\s()-]+$/.test(value)) {
    throw new Error('Nomor WhatsApp tidak valid. Gunakan 08… atau kode negara.');
  }
  let phone = value.replace(/[\s()+-]/g, '');
  if (phone.startsWith('0')) phone = `62${phone.slice(1)}`;
  if (!/^[1-9]\d{6,14}$/.test(phone)) throw new Error('Nomor WhatsApp harus terdiri dari 7–15 digit.');
  return phone;
}

export function insertEmoji(text: string, emoji: string, start: number, end: number) {
  const from = Math.max(0, Math.min(text.length, start));
  const to = Math.max(from, Math.min(text.length, end));
  const next = text.slice(0, from) + emoji + text.slice(to);
  return next.length <= 10000 ? { text: next, caret: from + emoji.length } : { text, caret: from };
}
