// src/pages/Chat.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { Send, Users, MessageCircle } from 'lucide-react';

const socket = io('http://localhost:5001');

const Chat = () => {
  const { user, isLoading, isAuthenticated } = useAuth();

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [roomId, setRoomId] = useState('general');

  const messagesEndRef = useRef(null);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 rounded-full border-emerald-500 border-t-transparent animate-spin"></div>
          <p className="text-gray-400">Loading chat...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center h-screen text-white bg-gray-950">
        <div className="text-center">
          <div className="mb-6 text-6xl">⚠️</div>
          <h2 className="mb-2 text-2xl font-semibold">User data not available</h2>
          <p className="mb-6 text-gray-400">Please ensure you are logged in correctly.</p>
        </div>
      </div>
    );
  }

  // Fetch all active users for chat list
  useEffect(() => {
    fetch('http://localhost:5001/api/chat/users', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setUsers(data || []))
      .catch(err => console.error('Failed to fetch users:', err));
  }, []);

  // Join room and load history
  useEffect(() => {
    const currentRoom = selectedUser 
      ? `private_${Math.min(user.user_id, selectedUser.user_id)}_${Math.max(user.user_id, selectedUser.user_id)}`
      : 'general';

    setRoomId(currentRoom);
    socket.emit('joinRoom', currentRoom);

    // Load previous messages
    fetch(`http://localhost:5001/api/chat/history/${currentRoom}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setMessages(data || []))
      .catch(() => setMessages([]));
  }, [selectedUser, user.user_id]);

  // Receive real-time messages
  useEffect(() => {
    const handleReceiveMessage = (msg) => {
      if (msg.room_id === roomId) {
        setMessages(prev => [...prev, msg]);
      }
    };

    socket.on('receiveMessage', handleReceiveMessage);

    return () => socket.off('receiveMessage', handleReceiveMessage);
  }, [roomId]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim() || !user) return;

    const messageData = {
      sender_id: user.user_id,
      sender_name: `${user.first_name || ''} ${user.surname || ''}`.trim() || user.name || 'User',
      receiver_id: selectedUser ? selectedUser.user_id : null,
      room_id: roomId,
      message: newMessage.trim(),
      role: user.role
    };

    socket.emit('sendMessage', messageData);
    setNewMessage('');
  };

  const startPrivateChat = (targetUser) => {
    setSelectedUser(targetUser);
  };

  return (
    <div className="flex h-screen text-white bg-gray-950">
      {/* Sidebar - Users List */}
      <div className="p-4 overflow-y-auto bg-gray-900 border-r border-gray-800 w-80">
        <div className="flex items-center gap-3 mb-6">
          <MessageCircle className="text-emerald-500" />
          <h2 className="text-2xl font-bold">Messages</h2>
        </div>

        <div className="mb-4">
          <button
            onClick={() => setSelectedUser(null)}
            className={`w-full text-left p-3 rounded-xl mb-2 flex items-center gap-3 ${!selectedUser ? 'bg-emerald-600' : 'hover:bg-gray-800'}`}
          >
            <Users size={20} />
            General Group Chat
          </button>
        </div>

        <h3 className="px-3 mb-3 text-sm text-gray-400">STAFF</h3>
        {users.map((u) => (
          <div
            key={u.user_id}
            onClick={() => startPrivateChat(u)}
            className={`p-3 rounded-xl mb-1 flex items-center gap-3 cursor-pointer hover:bg-gray-800 ${selectedUser?.user_id === u.user_id ? 'bg-emerald-700' : ''}`}
          >
            <div className="flex items-center justify-center w-10 h-10 font-bold rounded-full bg-emerald-700">
              {u.first_name?.[0] || '?'}
            </div>
            <div>
              <p className="font-medium">{u.first_name} {u.surname}</p>
              <p className="text-xs text-gray-400 capitalize">{u.role}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex flex-col flex-1">
        <div className="p-4 bg-gray-900 border-b border-gray-800">
          <h2 className="text-xl font-semibold">
            {selectedUser 
              ? `Chat with ${selectedUser.first_name} ${selectedUser.surname}` 
              : 'General Group Chat'}
          </h2>
          <p className="text-sm text-gray-400">
            {selectedUser ? 'Private Chat' : 'Everyone can see this'}
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 p-6 overflow-y-auto bg-gray-950">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`mb-4 ${msg.sender_id === user.user_id ? 'text-right' : 'text-left'}`}
            >
              <div className={`inline-block max-w-lg p-4 rounded-3xl ${msg.sender_id === user.user_id ? 'bg-emerald-600' : 'bg-gray-800'}`}>
                <p className="text-sm font-medium opacity-75">{msg.sender_name}</p>
                <p className="mt-1">{msg.message}</p>
                <p className="mt-2 text-xs text-right opacity-60">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-900 border-t border-gray-800">
          <div className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1 px-6 py-4 bg-gray-800 border border-gray-700 rounded-2xl focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={sendMessage}
              className="flex items-center justify-center px-8 bg-emerald-600 hover:bg-emerald-700 rounded-2xl"
            >
              <Send size={22} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;