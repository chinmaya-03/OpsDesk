import { createContext } from 'react';

// Holds the live Socket.IO connection, or null while logged out / not yet connected.
// Filled in by SocketProvider; components listen to events with the useSocketEvent() hook.
const SocketContext = createContext(null);

export default SocketContext;
