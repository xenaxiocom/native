// Step 151 C: Rooms of one company as a stack — the channels and conversations, then one of
// them. The XenRooms app has it as its root navigator; the Xenaxio app has it inside its
// Rooms tab. Both open a room from a notification by its route name:
//   XenRooms: navigation.navigate('Room', { roomId })
//   Xenaxio:  navigation.navigate('Rooms', { screen: 'Room', params: { roomId } })
import { useIsFocused } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack';
import { type ReactNode, useLayoutEffect } from 'react';
import type { RoomsHost } from '../host';
import type { ChatClient } from '../matrix/client';
import { Conversation } from '../screens/Conversation';
import { RoomList } from '../screens/RoomList';
import { useChatClient } from '../useChat';
import { roomTitle } from './title';

export type RoomsStackParams = {
  Home: undefined;
  Room: { roomId: string };
};

export interface RoomsStackProps {
  client: ChatClient;
  host: RoomsHost;
  /** The list's title (the company's name). */
  title: string;
  /** Left of the list's title: XenRooms puts the company mark there (it opens the companies). */
  headerLeft?: () => ReactNode;
  /** Right of the list's title. */
  headerRight?: () => ReactNode;
  /** Under the list (XenRooms: the companies drawer). */
  children?: ReactNode;
  /** Whether the stack shows its own header (false when the host app draws one). */
  headerShown?: boolean;
}

const Stack = createNativeStackNavigator<RoomsStackParams>();

export function RoomsStack({ client, host, title, headerLeft, headerRight, children, headerShown = true }: RoomsStackProps) {
  return (
    <Stack.Navigator screenOptions={{ headerShown }}>
      <Stack.Screen name="Home" options={{ title, headerLeft, headerRight }}>
        {({ navigation }) => (
          <>
            <RoomList client={client} onOpen={(roomId) => navigation.navigate('Room', { roomId })} />
            {children}
          </>
        )}
      </Stack.Screen>
      <Stack.Screen name="Room">{(props) => <RoomScreen {...props} client={client} host={host} />}</Stack.Screen>
    </Stack.Navigator>
  );
}

function RoomScreen({ route, navigation, client, host }: NativeStackScreenProps<RoomsStackParams, 'Room'> & { client: ChatClient; host: RoomsHost }) {
  const version = useChatClient(client);
  const focused = useIsFocused();
  const { roomId } = route.params;

  useLayoutEffect(() => {
    void version;
    const name = roomTitle(client, roomId);
    if (name) navigation.setOptions({ title: name });
  }, [client, roomId, navigation, version]);

  return <Conversation client={client} host={host} roomId={roomId} active={focused} />;
}
