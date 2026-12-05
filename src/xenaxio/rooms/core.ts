// xenaxio (step 151 C): what the Rooms tab decides without React Native, so it can be tested.

/** `https://acme.xenaxio.com/api` (a Xenaxio account's server address) → `https://acme.xenaxio.com`. */
export function roomsOrigin(serverUrl: string): string {
  const url = new URL(serverUrl);
  return url.origin;
}

/** A tapped Rooms notification of the platform: the room and whose it is (a platform user id). */
export interface ChatTap {
  roomId: string;
  account: string | null;
}

/** iPhone: the APNs payload's `body`; Android: the FCM data the launch intent carried. */
export function chatTapOf(data: unknown): ChatTap | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.kind !== 'xenaxio-chat' || typeof d.roomId !== 'string' || !d.roomId.startsWith('!')) return null;
  return { roomId: d.roomId, account: typeof d.account === 'string' && d.account ? d.account : null };
}

interface CountedRoom {
  membership: string;
  kind: string;
  notifications: number;
  highlights: number;
}

/** The tab's red count, as in the web client: mentions in channels, every unread direct message. */
export function roomsBadge(rooms: Iterable<CountedRoom>): number {
  let n = 0;
  for (const r of rooms) if (r.membership === 'join') n += r.kind === 'dm' ? r.notifications : r.highlights;
  return n;
}

/** What the tab shows on the tab bar: nothing, or up to "99+". */
export function badgeLabel(count: number): string | undefined {
  return count > 0 ? (count > 99 ? '99+' : String(count)) : undefined;
}
