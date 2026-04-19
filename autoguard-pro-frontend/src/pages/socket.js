// src/socket.js
import { io } from 'socket.io-client';

const socket = io('http://localhost:5001', {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  timeout: 15000,
  autoConnect: false,        // We'll connect when needed
  withCredentials: true
});

// Connection events
socket.on('connect', () => {
  console.log('✅ Socket.IO connected to backend');
});

socket.on('connect_error', (err) => {
  console.error('❌ Socket connection failed:', err.message);
});

socket.on('disconnect', (reason) => {
  console.warn('⚠️ Socket disconnected:', reason);
});

socket.on('reconnect', () => {
  console.log('🔄 Socket reconnected successfully');
});

export default socket;