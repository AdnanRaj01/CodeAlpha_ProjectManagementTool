import { io } from 'socket.io-client';
import api from '../api/axios.js';

// The WebSocket server is the same backend as the API. Defaults to the local backend.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// One shared connection for the whole app. <SocketManager /> connects it after login.
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  transports: ['websocket'],
  // Runs on every (re)connect, so the server always receives a fresh short-lived token
  auth: (cb) => {
    api
      .get('/auth/socket-token')
      .then((res) => cb({ token: res.data.token }))
      .catch(() => cb({}));
  },
});