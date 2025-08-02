import { logger } from '../utils/logger.js';

export const setupSocketIO = (io) => {
  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.id}`);

    // Join user to their location-based room
    socket.on('join-location', (data) => {
      const { latitude, longitude, radius = 3 } = data;
      const roomName = `location-${latitude.toFixed(2)}-${longitude.toFixed(2)}-${radius}`;
      
      socket.join(roomName);
      socket.locationRoom = roomName;
      
      logger.info(`User ${socket.id} joined room: ${roomName}`);
    });

    // Join user to their personal room for notifications
    socket.on('join-user', (userId) => {
      const userRoom = `user-${userId}`;
      socket.join(userRoom);
      socket.userRoom = userRoom;
      
      logger.info(`User ${socket.id} joined user room: ${userRoom}`);
    });

    // Handle issue updates
    socket.on('issue-updated', (data) => {
      const { issueId, status, location } = data;
      
      // Notify users in the same area about the update
      if (location && location.coordinates) {
        const [longitude, latitude] = location.coordinates;
        const roomName = `location-${latitude.toFixed(2)}-${longitude.toFixed(2)}-3`;
        
        io.to(roomName).emit('issue-status-changed', {
          issueId,
          status,
          timestamp: new Date()
        });
      }
    });

    // Handle new issue reports
    socket.on('issue-reported', (data) => {
      const { issue, location } = data;
      
      // Notify users in the same area about the new issue
      if (location && location.coordinates) {
        const [longitude, latitude] = location.coordinates;
        const roomName = `location-${latitude.toFixed(2)}-${longitude.toFixed(2)}-3`;
        
        io.to(roomName).emit('new-issue-reported', {
          issue,
          timestamp: new Date()
        });
      }
    });

    // Handle user notifications
    socket.on('send-notification', (data) => {
      const { userId, notification } = data;
      const userRoom = `user-${userId}`;
      
      io.to(userRoom).emit('notification', {
        ...notification,
        timestamp: new Date()
      });
    });

    // Handle admin notifications
    socket.on('admin-notification', (data) => {
      const { notification } = data;
      
      io.to('admin-room').emit('admin-notification', {
        ...notification,
        timestamp: new Date()
      });
    });

    // Handle typing indicators
    socket.on('typing-start', (data) => {
      const { issueId, userId } = data;
      socket.to(`issue-${issueId}`).emit('user-typing', {
        userId,
        isTyping: true
      });
    });

    socket.on('typing-stop', (data) => {
      const { issueId, userId } = data;
      socket.to(`issue-${issueId}`).emit('user-typing', {
        userId,
        isTyping: false
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${socket.id}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('Socket error:', error);
    });
  });

  // Admin room for admin notifications
  io.of('/admin').on('connection', (socket) => {
    logger.info(`Admin connected: ${socket.id}`);
    
    socket.join('admin-room');
    
    socket.on('disconnect', () => {
      logger.info(`Admin disconnected: ${socket.id}`);
    });
  });

  return io;
};

// Utility functions for emitting events
export const emitIssueUpdate = (io, issue, status) => {
  if (issue.location && issue.location.coordinates) {
    const [longitude, latitude] = issue.location.coordinates;
    const roomName = `location-${latitude.toFixed(2)}-${longitude.toFixed(2)}-3`;
    
    io.to(roomName).emit('issue-status-changed', {
      issueId: issue._id,
      status,
      timestamp: new Date()
    });
  }
};

export const emitNewIssue = (io, issue) => {
  if (issue.location && issue.location.coordinates) {
    const [longitude, latitude] = issue.location.coordinates;
    const roomName = `location-${latitude.toFixed(2)}-${longitude.toFixed(2)}-3`;
    
    io.to(roomName).emit('new-issue-reported', {
      issue,
      timestamp: new Date()
    });
  }
};

export const emitUserNotification = (io, userId, notification) => {
  const userRoom = `user-${userId}`;
  
  io.to(userRoom).emit('notification', {
    ...notification,
    timestamp: new Date()
  });
};

export const emitAdminNotification = (io, notification) => {
  io.to('admin-room').emit('admin-notification', {
    ...notification,
    timestamp: new Date()
  });
}; 