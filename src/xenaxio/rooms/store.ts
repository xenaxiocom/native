// xenaxio (step 151 C): the company of the open Xenaxio account, for the Rooms tab. One chat
// client per account, kept in memory so switching back is instant; only the open one syncs,
// and only while the app is in front (in the background the platform's push takes over).
import { ChatClient, createTransport, roomsApi, type RoomsHost } from '@xenaxio/rooms-native';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { jmapClient } from '../../api/jmap-client';
import { useAccountStore } from '../../stores/account-store';
import { isXenaxioServerUrl } from '../platform-sign-in';
import { roomsOrigin } from './core';

export interface RoomsCompany {
  /** The app's account id. */
  accountId: string;
  host: RoomsHost;
  /** The platform's id of the person (what a notification's `account` names). */
  userId: string;
  company: string;
  portal: { color?: string | null; colorText?: string | null } | null;
}

interface RoomsState {
  /** The open account's company when its chat is on; null otherwise (no tab). */
  company: RoomsCompany | null;
  refresh: (accountId: string | null) => Promise<void>;
}

interface Me {
  user: { id: string };
  tenant: { name: string };
  portal?: { color?: string | null; colorText?: string | null } | null;
}

const clients = new Map<string, ChatClient>();
let foreground = AppState.currentState === 'active';
let seq = 0;

export function roomsClientOf(company: RoomsCompany): ChatClient {
  const key = `${company.accountId}\n${company.host.token}`;
  let client = clients.get(key);
  if (!client) {
    for (const [k, c] of clients) if (k.startsWith(`${company.accountId}\n`)) (c.stop(), clients.delete(k));
    client = new ChatClient(createTransport(company.host));
    clients.set(key, client);
  }
  return client;
}

function runOnly(company: RoomsCompany | null) {
  const active = company && foreground ? roomsClientOf(company) : null;
  for (const c of clients.values()) if (c !== active) c.stop();
  if (active) void active.start().catch(() => undefined);
}

/** The platform address and token of an app account, if it is a Xenaxio one. */
export async function xenaxioHost(accountId: string): Promise<RoomsHost | null> {
  const entry = useAccountStore.getState().getAccountById(accountId);
  if (!entry || !isXenaxioServerUrl(entry.serverUrl)) return null;
  const token = (await jmapClient.getStoredCredentials(accountId).catch(() => null))?.accessToken;
  return token ? { origin: roomsOrigin(entry.serverUrl), token } : null;
}

export const useRoomsStore = create<RoomsState>((set) => ({
  company: null,
  refresh: async (accountId) => {
    const mine = ++seq;
    const host = accountId ? await xenaxioHost(accountId) : null;
    let company: RoomsCompany | null = null;
    if (accountId && host) {
      try {
        const [status, me] = await Promise.all([roomsApi<{ enabled: boolean }>(host, '/chat/status'), roomsApi<Me>(host, '/me')]);
        if (status.enabled) company = { accountId, host, userId: me.user.id, company: me.tenant.name, portal: me.portal ?? null };
      } catch {
        company = null;
      }
    }
    if (mine !== seq) return;
    set({ company });
    runOnly(company);
  },
}));

AppState.addEventListener('change', (state) => {
  foreground = state === 'active';
  runOnly(useRoomsStore.getState().company);
});

/** The app account whose platform person a notification names (asks each Xenaxio account). */
export async function accountOfPlatformUser(userId: string): Promise<string | null> {
  const open = useRoomsStore.getState().company;
  if (open?.userId === userId) return open.accountId;
  for (const entry of useAccountStore.getState().accounts) {
    const host = await xenaxioHost(entry.id);
    if (!host) continue;
    const me = await roomsApi<Me>(host, '/me').catch(() => null);
    if (me?.user.id === userId) return entry.id;
  }
  return null;
}
