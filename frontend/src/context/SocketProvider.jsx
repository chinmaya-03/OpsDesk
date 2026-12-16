import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import SocketContext from './SocketContext.js';
import { API_BASE_URL, TOKEN_STORAGE_KEY } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.js';

// The API lives at http://host:5000/api, but Socket.IO listens on the server root (http://host:5000).
const SOCKET_URL = new URL(API_BASE_URL, window.location.origin).origin;

// Opens one live connection while someone is logged in, and closes it when they log out.
function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  let userId = null;
  if (user) {
    userId = user._id;
  }

  useEffect(() => {
    if (userId === null) {
      return;
    }

    // Log in to the socket with the same token the API uses.
    const newSocket = io(SOCKET_URL, {
      auth: { token: localStorage.getItem(TOKEN_STORAGE_KEY) },
    });

    // Share the connection only once it is actually connected.
    newSocket.on('connect', () => {
      setSocket(newSocket);
    });

    // Runs on logout (userId changes) or when the app closes.
    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [userId]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export default SocketProvider;
