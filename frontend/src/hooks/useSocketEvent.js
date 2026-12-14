import { useContext, useEffect, useEffectEvent } from 'react';
import SocketContext from '../context/SocketContext.js';

// Runs `handler(payload)` every time the server sends `eventName`.
// Example: useSocketEvent('incident:created', (payload) => { ... });
export const useSocketEvent = (eventName, handler) => {
  const socket = useContext(SocketContext);

  // useEffectEvent always calls the newest version of `handler`, so the listener
  // below doesn't need to be removed and added again on every render.
  const onEvent = useEffectEvent((payload) => {
    handler(payload);
  });

  useEffect(() => {
    if (socket === null) {
      return;
    }

    const listener = (payload) => {
      onEvent(payload);
    };
    socket.on(eventName, listener);

    // Stop listening when the component disappears.
    return () => {
      socket.off(eventName, listener);
    };
  }, [socket, eventName]);
};
