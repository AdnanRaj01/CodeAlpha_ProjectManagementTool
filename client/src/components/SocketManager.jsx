import { useEffect } from 'react';
import useAuth from '../hooks/useAuth.js';
import { socket } from '../lib/socket.js';

// Keeps the live connection open while a user is logged in (renders nothing)
export default function SocketManager() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    let retry;

    // If the server was asleep or the token request failed, the handshake is rejected and
    // socket.io does not retry on its own. Try again every few seconds.
    const onConnectError = () => {
      if (!socket.active) retry = setTimeout(() => socket.connect(), 3000);
    };

    socket.on('connect_error', onConnectError);
    socket.connect();

    return () => {
      clearTimeout(retry);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
    };
  }, [userId]);

  return null;
}