import { Server } from 'socket.io';
import env from '../config/env.js';
import User from '../models/user.model.js';
import { verifyAccessToken } from '../utils/token.js';

// Stays null until initSocket runs. Scripts and tests never start it, so every helper checks first.
let io = null;

// Same checks as the authenticate middleware, but for a socket connection.
// The browser sends its token with: io(URL, { auth: { token } })
const authenticateSocket = async (socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication required'));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new Error('Invalid or expired token'));
  }

  // Express catches errors in async handlers for us; Socket.IO does not, so we catch them here.
  let user;
  try {
    user = await User.findById(payload.sub);
  } catch {
    return next(new Error('Could not verify user'));
  }

  if (!user || !user.isActive) {
    return next(new Error('User not found or deactivated'));
  }

  socket.data.user = user;
  next();
};

// Rooms are named groups of connections. Joining them lets us message
// "this one user" or "every engineer" without tracking sockets ourselves.
const joinRooms = (socket) => {
  const user = socket.data.user;
  socket.join(`user:${user._id}`);
  socket.join(`role:${user.role}`);
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl },
  });

  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    joinRooms(socket);
  });
};

export const emitToRooms = (rooms, eventName, payload) => {
  if (!io) {
    return;
  }
  io.to(rooms).emit(eventName, payload);
};

export const emitToEveryone = (eventName, payload) => {
  if (!io) {
    return;
  }
  io.emit(eventName, payload);
};

// Used when an admin deactivates a user or changes their role: their open
// connections are closed, so they must reconnect (and be checked) again.
export const disconnectUser = (userId) => {
  if (!io) {
    return;
  }
  io.in(`user:${userId}`).disconnectSockets(true);
};
