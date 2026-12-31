export type DirectoryContact = { id: number; name: string | null; phoneNumber: string; profilePictureUrl: string | null };
export function displayContactNumber(number: string) {
  return number.replace(/@s\.whatsapp\.net$/, '');
}
export function contactTitle(contact: DirectoryContact) {
  return contact.name?.trim() || displayContactNumber(contact.phoneNumber);
}
export function groupContacts(contacts: DirectoryContact[], search: string) {
  const query = search.trim().toLocaleLowerCase('id');
  const sorted = contacts.filter(contact => `${contact.name || ''} ${contact.phoneNumber}`.toLocaleLowerCase('id').includes(query))
    .sort((a,b) => contactTitle(a).localeCompare(contactTitle(b), 'id', { sensitivity: 'base', numeric: true }) || a.id - b.id);
  const groups = new Map<string, DirectoryContact[]>();
  for (const contact of sorted) {
    const initial = contactTitle(contact).charAt(0).toLocaleUpperCase('id');
    const group = /^[A-Z]$/.test(initial) ? initial : '#';
    groups.set(group, [...(groups.get(group) || []), contact]);
  }
  return [...groups].sort(([a],[b]) => a === '#' ? b === '#' ? 0 : 1 : b === '#' ? -1 : a.localeCompare(b));
}
