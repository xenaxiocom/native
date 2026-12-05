// The header of a conversation: "# name" for a channel, the person's name for a direct one.
import type { ChatClient, Room } from '../matrix/client';

export function roomTitle(client: Pick<ChatClient, 'roomName'> & { rooms: Map<string, Room> }, roomId: string): string | null {
  const room = client.rooms.get(roomId);
  if (!room) return null;
  const name = client.roomName(room);
  return room.kind === 'channel' ? `# ${name}` : name;
}
