import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { parse } from 'cookie';
import User from '../models/User.js';
import Project from '../models/Project.js';
import { env } from '../config/env.js';

let io = null;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrls, credentials: true },
  });

  // Authenticate every socket connection using the same JWT
  io.use(async (socket, next) => {
    try {
      // Preferred: short-lived socket token from GET /api/auth/socket-token. Fallback: the login cookie.
      const cookies = parse(socket.handshake.headers.cookie || '');
      const token = socket.handshake.auth?.token || cookies.token;
      if (!token) return next(new Error('Not authenticated'));

      const decoded = jwt.verify(token, env.jwtSecret);
      if (decoded.purpose && decoded.purpose !== 'socket') return next(new Error('Invalid token'));
      const user = await User.findById(decoded.id).select('_id name role');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // Personal room => notifications
    socket.join(`user:${socket.user._id}`);

    // Project room => live board updates (only for members)
    socket.on('join-project', async (projectId, ack) => {
      try {
        const project = await Project.findById(projectId).select('members');
        const allowed =
          project &&
          (socket.user.role === 'admin' ||
            project.members.some((m) => m.user.toString() === socket.user._id.toString()));
        if (!allowed) return ack?.({ ok: false, message: 'Not allowed' });
        socket.join(`project:${projectId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, message: 'Failed to join project' });
      }
    });

    socket.on('leave-project', (projectId) => socket.leave(`project:${projectId}`));
  });

  return io;
};

export const emitToProject = (projectId, event, payload) => {
  io?.to(`project:${projectId}`).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
  io?.to(`user:${userId}`).emit(event, payload);
};


// When a member is removed, stop their live updates for that project immediately
export const removeUserFromProjectRoom = (userId, projectId) => {
  io?.in(`user:${userId}`).socketsLeave(`project:${projectId}`);
};

// Disconnects every websocket client and closes the HTTP server (used for a graceful shutdown)
export const closeSocket = () =>
  new Promise((resolve) => {
    if (!io) return resolve();
    io.close(() => resolve());
  });
