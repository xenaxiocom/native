// xenaxio (step 151 C): the Rooms tab's own logic, the copied package and the colour rule.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { badgeLabel, chatTapOf, roomsBadge, roomsOrigin } from '../rooms/core';

const ROOT = path.resolve(__dirname, '../../..');

describe('Rooms tab', () => {
  it('talks to the company portal of a Xenaxio account', () => {
    expect(roomsOrigin('https://acme.xenaxio.com/api')).toBe('https://acme.xenaxio.com');
    expect(roomsOrigin('https://chat.acme.de/api/')).toBe('https://chat.acme.de');
  });

  it('opens only the platform’s Rooms notifications', () => {
    expect(chatTapOf({ kind: 'xenaxio-chat', roomId: '!abc:acme.xenaxio.com', account: 'u1' })).toEqual({ roomId: '!abc:acme.xenaxio.com', account: 'u1' });
    expect(chatTapOf({ kind: 'xenaxio-chat', roomId: '!abc:acme.xenaxio.com' })).toEqual({ roomId: '!abc:acme.xenaxio.com', account: null });
    expect(chatTapOf({ kind: 'jmap-email-push', roomId: '!abc:x' })).toBeNull();
    expect(chatTapOf({ kind: 'xenaxio-chat', roomId: 'abc' })).toBeNull();
    expect(chatTapOf(null)).toBeNull();
  });

  it('counts as the web client: mentions in channels, every unread direct message, joined rooms only', () => {
    const rooms = [
      { membership: 'join', kind: 'channel', notifications: 9, highlights: 1 },
      { membership: 'join', kind: 'dm', notifications: 2, highlights: 0 },
      { membership: 'invite', kind: 'dm', notifications: 5, highlights: 5 },
    ];
    expect(roomsBadge(rooms)).toBe(3);
    expect(badgeLabel(0)).toBeUndefined();
    expect(badgeLabel(7)).toBe('7');
    expect(badgeLabel(120)).toBe('99+');
  });

  it('the Rooms package in vendor/ is the copy VENDOR.json names', () => {
    const out = execFileSync('node', ['scripts/sync-rooms.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
    expect(out).toMatch(/vendor\/rooms-native OK/);
  });

  it('takes its colours from the theme only (platform rule 11)', () => {
    const dir = path.join(ROOT, 'src/xenaxio/rooms');
    const offenders = readdirSync(dir)
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .flatMap((f) => (readFileSync(path.join(dir, f), 'utf8').match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/g) ?? []).map((m) => `${f}: ${m}`));
    expect(offenders).toEqual([]);
  });
});
