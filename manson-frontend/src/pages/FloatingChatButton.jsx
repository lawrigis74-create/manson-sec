// src/components/FloatingChatButton.jsx
import React, { useState, useEffect, useContext, useRef } from 'react';
import { MessageCircle, X, Send, Users } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import io from 'socket.io-client';

const socket = io('http://localhost:5001');

const FloatingChatButton = () => {
  const { user } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [roomId, setRoomId] = useState('general');

  const messagesEndRef = useRef(null);

  // Fetch users
  useEffect(() => {
    if (!user) return;
    fetch('http://localhost:5001/api/chat/users', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(err => console.error(err));
  }, [user]);

  // Join room and load messages when chat opens or user changes
  useEffect(() => {
    if (!user || !isOpen) return;

    const currentRoom = selectedUser 
      ? `private_${Math.min(user.user_id, selectedUser.user_id)}_${Math.max(user.user_id, selectedUser.user_id)}`
      : 'general';

    setRoomId(currentRoom);
    socket.emit('joinRoom', currentRoom);

    fetch(`http://localhost:5001/api/chat/history/${currentRoom}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setMessages(data || []))
      .catch(() => setMessages([]));
  }, [selectedUser, user, isOpen]);

  // Real-time messages
  useEffect(() => {
    socket.on('receiveMessage', (msg) => {
      if (msg.room_id === roomId) {
        setMessages(prev => [...prev, msg]);
      }
      if (msg.sender_id !== user?.user_id) {
        setUnreadCount(prev => prev + 1);
      }
    });

    return () => socket.off('receiveMessage');
  }, [roomId, user]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim() || !user) return;

    const messageData = {
      sender_id: user.user_id,
      sender_name: `${user.first_name} ${user.surname}`,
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

  const closeChat = () => {
    setIsOpen(false);
    setSelectedUser(null);
  };

  if (!user) return null;

  return (
    <>
      {/* Floating Button */}
      <div className="fixed z-50 bottom-8 right-8">
        <button
          onClick={() => setIsOpen(true)}
          className="relative flex items-center justify-center w-16 h-16 text-white transition-all shadow-2xl bg-emerald-600 hover:bg-emerald-700 rounded-3xl hover:scale-110 active:scale-95"
        >
          <MessageCircle size={28} />
          {unreadCount > 0 && (
            <div className="absolute flex items-center justify-center w-6 h-6 text-xs font-bold text-white bg-red-500 rounded-full -top-1 -right-1 ring-2 ring-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </div>
          )}
        </button>
      </div>

      {/* Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="bg-gray-950 rounded-3xl shadow-2xl w-full max-w-6xl h-[90vh] flex overflow-hidden border border-gray-800">
            
            {/* Sidebar - Users */}
            <div className="flex flex-col bg-gray-900 border-r border-gray-800 w-80">
              <div className="flex items-center justify-between p-5 border-b border-gray-800">
                <div className="flex items-center gap-3">
                  <MessageCircle className="text-emerald-500" />
                  <h2 className="text-xl font-bold">Messages</h2>
                </div>
                <button onClick={closeChat} className="text-gray-400 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="p-4">
                <button
                  onClick={() => setSelectedUser(null)}
                  className={`w-full text-left p-3 rounded-xl mb-2 flex items-center gap-3 ${!selectedUser ? 'bg-emerald-600' : 'hover:bg-gray-800'}`}
                >
                  <Users size={20} />
                  General Group Chat
                </button>
              </div>

              <div className="px-4 mb-2">
                <h3 className="px-3 text-sm text-gray-400">STAFF</h3>
              </div>

              <div className="flex-1 px-3 overflow-y-auto">
                {users.map((u) => (
                  <div
                    key={u.user_id}
                    onClick={() => startPrivateChat(u)}
                    className={`p-3 rounded-xl mb-1 flex items-center gap-3 cursor-pointer hover:bg-gray-800 ${selectedUser?.user_id === u.user_id ? 'bg-emerald-700' : ''}`}
                  >
                    <div className="flex items-center justify-center w-10 h-10 font-bold rounded-full bg-emerald-700">
                      {u.first_name[0]}
                    </div>
                    <div>
                      <p className="font-medium">{u.first_name} {u.surname}</p>
                      <p className="text-xs text-gray-400 capitalize">{u.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between p-5 bg-gray-900 border-b border-gray-800">
                <div>
                  <h2 className="text-xl font-semibold">
                    {selectedUser 
                      ? `Chat with ${selectedUser.first_name} ${selectedUser.surname}` 
                      : 'General Group Chat'}
                  </h2>
                  <p className="text-sm text-gray-400">
                    {selectedUser ? 'Private' : 'Everyone can see this'}
                  </p>
                </div>
                <button onClick={closeChat} className="text-gray-400 hover:text-white">
                  <X size={24} />
                </button>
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

              {/* Input */}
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
        </div>
      )}
    </>
  );
};

export default FloatingChatButton;