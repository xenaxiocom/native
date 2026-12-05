// xenaxio (step 151 C): the Rooms tab's red count, live from the open company's chat client.
import { useEffect, useState } from 'react';
import { roomsBadge } from './core';
import { roomsClientOf, useRoomsStore } from './store';

export function useRoomsBadge(): number {
  const company = useRoomsStore((s) => s.company);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!company) {
      setCount(0);
      return undefined;
    }
    const client = roomsClientOf(company);
    const update = () => setCount(roomsBadge(client.rooms.values()));
    update();
    return client.subscribe(update);
  }, [company]);
  return count;
}
