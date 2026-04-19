import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../config/api';   // ← Import the new userApi

const Message = () => {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  // States
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState(null);

  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState({});
  const [newMessageText, setNewMessageText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkMessageText, setBulkMessageText] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [messageLog, setMessageLog] = useState([]);
  const [activeTab, setActiveTab] = useState(
    user?.role === 'admin' ? 'dashboard' : 'inbox'
  );

  const messagesEndRef = useRef(null);

  // ===================== FETCH USERS + CLIENTS =====================
  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      setUsersError(null);

      const data = await userApi.getAllUsersAndClients();

      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch users and clients:', err);
      setUsersError(
        err.message.includes('404') 
          ? "Backend routes /api/users or /api/clients not found. Please create them."
          : "Failed to load contacts. Make sure backend is running."
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  // Fetch on mount
  useEffect(() => {
    if (user) {
      fetchUsers();
    }
  }, [user]);

  // ===================== ROLE PERMISSIONS =====================
  const getAllowedRecipientRoles = (role) => {
    const allRoles = [
      'director', 'operational_manager', 'general_manager', 'supervisor',
      'guard', 'receptionist', 'client', 'hr', 'accountant', 'admin'
    ];

    switch (role) {
      case 'director':
      case 'general_manager':
      case 'admin':
        return allRoles;
      case 'operational_manager':
        return ['guard', 'supervisor'];
      case 'guard':
        return ['supervisor', 'operational_manager'];
      case 'receptionist':
        return allRoles.filter(r => !['guard', 'client'].includes(r));
      case 'client':
        return ['director', 'guard', 'general_manager', 'accountant'];
      case 'hr':
        return allRoles.filter(r => r !== 'guard');
      case 'accountant':
        return allRoles;
      case 'supervisor':
        return ['guard', 'operational_manager'];
      default:
        return [];
    }
  };

  const allowedContacts = users.filter(
    u => u.id !== user?.id && getAllowedRecipientRoles(user?.role).includes(u.role)
  );

  const canUseBulkMessage = ['director', 'admin', 'hr', 'supervisor'].includes(user?.role);

  const getBulkTargets = (role) => {
    if (['director', 'admin', 'hr'].includes(role)) return 'ALL USERS';
    if (role === 'supervisor') return 'ALL GUARDS ONLY';
    return null;
  };

  const canReply = (partnerRole) => {
    if (user?.role !== 'guard') return true;
    return !['director', 'admin', 'general_manager'].includes(partnerRole);
  };

  // ===================== PERSISTENCE + SCROLL =====================
  useEffect(() => {
    const saved = localStorage.getItem('chatMessages');
    if (saved) setMessages(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedChat]);

  // Typing indicator
  useEffect(() => {
    if (newMessageText.length > 0) {
      setIsTyping(true);
      const timeout = setTimeout(() => setIsTyping(false), 1500);
      return () => clearTimeout(timeout);
    } else {
      setIsTyping(false);
    }
  }, [newMessageText]);

  // Fake notification
  useEffect(() => {
    const timer = setTimeout(() => {
      setNotifications([{ id: Date.now(), sender: 'System', message: 'New announcement for all staff' }]);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // ===================== SEND MESSAGE =====================
  const sendMessage = (text, recipientId) => {
    if (!text.trim()) return;

    const newMsg = {
      id: Date.now(),
      senderId: user.id,
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => ({
      ...prev,
      [recipientId]: [...(prev[recipientId] || []), newMsg]
    }));

    setNewMessageText('');
  };

  const sendBulkMessage = () => {
    if (!bulkMessageText.trim()) return;

    setNotifications(prev => [...prev, {
      id: Date.now(),
      sender: 'System',
      message: `✅ Bulk message sent to ${getBulkTargets(user.role)}`
    }]);

    setBulkMessageText('');
    setShowBulkModal(false);
  };

  const clearChat = () => {
    if (!selectedChat) return;
    if (!confirm(`Clear all messages with ${selectedChat.name}?`)) return;

    setMessages(prev => {
      const updated = { ...prev };
      delete updated[selectedChat.id];
      return updated;
    });
  };

  // ===================== RENDER =====================
  if (authLoading || loadingUsers) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-6 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
          <p className="text-gray-600">Loading contacts from database...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <p className="text-gray-600">Please log in to access messages.</p>
      </div>
    );
  }

  const currentUser = user;

  return (
    <div className="flex h-screen font-sans bg-gray-50">
      {/* SIDEBAR */}
      <div className="flex flex-col bg-white border-r shadow-sm w-80">
        <div className="p-5 border-b">
          <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center justify-center w-10 h-10 text-lg font-medium text-white bg-blue-600 rounded-2xl">
              {currentUser.name?.[0] || '?'}
            </div>
            <div>
              <div className="font-semibold">{currentUser.name}</div>
              <div className="text-xs capitalize text-emerald-600">
                {currentUser.role?.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="p-5 border-b">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-700">Notifications</h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs text-blue-700">
              {notifications.length}
            </span>
          </div>
          <div className="space-y-2 overflow-auto text-sm max-h-52">
            {notifications.length === 0 ? (
              <p className="text-xs italic text-gray-400">No new notifications</p>
            ) : (
              notifications.map(notif => (
                <div key={notif.id} className="p-3 border border-gray-100 rounded-2xl bg-gray-50">
                  <div className="font-medium text-blue-700">{notif.sender}</div>
                  <div className="mt-1 text-xs text-gray-600">{notif.message}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Contacts */}
        <div className="flex-1 p-5 overflow-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-700">Contacts</h2>
            <span className="text-xs text-gray-400">{allowedContacts.length} visible</span>
          </div>

          {usersError ? (
            <div className="py-10 text-center">
              <p className="mb-4 text-red-600">{usersError}</p>
              <button 
                onClick={fetchUsers}
                className="px-8 py-3 font-medium text-white transition-colors bg-blue-600 hover:bg-blue-700 rounded-2xl"
              >
                Retry Loading Contacts
              </button>
            </div>
          ) : allowedContacts.length === 0 ? (
            <p className="p-6 italic text-center text-gray-500">
              No contacts available for your role ({currentUser.role}).
            </p>
          ) : (
            allowedContacts.map(u => (
              <div
                key={u.id}
                onClick={() => setSelectedChat(u)}
                className={`mb-2 flex cursor-pointer items-center gap-3 rounded-2xl p-3 hover:bg-blue-50 transition-colors ${
                  selectedChat?.id === u.id ? 'bg-blue-50 border border-blue-200' : ''
                }`}
              >
                <div className="flex items-center justify-center text-sm font-medium text-white h-9 w-9 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500">
                  {u.name?.[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{u.name}</div>
                  <div className="text-xs text-gray-500 capitalize">{u.role?.replace('_', ' ')}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {canUseBulkMessage && (
          <div className="p-5 border-t">
            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center justify-center w-full gap-3 px-6 py-4 font-semibold text-white shadow-lg rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              📢 MESSAGE ALL USERS
            </button>
          </div>
        )}
      </div>

      {/* MAIN CHAT AREA */}
      <div className="flex flex-col flex-1">
        {!selectedChat ? (
          <div className="flex flex-col items-center justify-center flex-1 px-8 text-center">
            <div className="mb-6 text-7xl">💬</div>
            <h3 className="mb-2 text-2xl font-semibold text-gray-800">Welcome to Messages</h3>
            <p className="max-w-xs text-gray-500">Select a contact on the left to start chatting.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between h-16 px-6 bg-white border-b">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center text-lg font-medium text-white h-9 w-9 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500">
                  {selectedChat.name?.[0] || '?'}
                </div>
                <div>
                  <div className="text-lg font-semibold">{selectedChat.name}</div>
                  <div className="flex items-center gap-1 text-xs text-emerald-500">
                    <div className="w-2 h-2 rounded-full animate-pulse bg-emerald-500" /> Online
                  </div>
                </div>
              </div>
              <button
                onClick={clearChat}
                className="px-4 py-2 text-sm font-medium text-red-600 transition-colors rounded-xl bg-red-50 hover:bg-red-100"
              >
                Clear Chat
              </button>
            </div>

            <div className="flex-1 overflow-auto p-6 space-y-7 bg-[radial-gradient(#f8fafc_1px,#f1f5f9_1px)] bg-[length:4px_4px]">
              {messages[selectedChat.id]?.length > 0 ? (
                messages[selectedChat.id].map(msg => {
                  const isMine = msg.senderId === currentUser.id;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-md rounded-3xl px-5 py-3 ${isMine ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white shadow-sm rounded-bl-none'}`}>
                        <p>{msg.text}</p>
                        <div className={`mt-2 text-right text-[10px] opacity-70 ${isMine ? 'text-blue-200' : 'text-gray-400'}`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <div className="mb-4 text-6xl">💬</div>
                  <p>No messages yet. Start the conversation!</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {canReply(selectedChat.role) ? (
              <div className="p-5 bg-white border-t">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    placeholder="Type your reply..."
                    className="flex-1 py-4 text-base border border-gray-200 outline-none rounded-3xl px-7 focus:border-blue-300"
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage(newMessageText, selectedChat.id)}
                  />
                  <button
                    onClick={() => sendMessage(newMessageText, selectedChat.id)}
                    className="flex items-center justify-center text-2xl text-white bg-blue-600 shadow-lg h-14 w-14 rounded-3xl hover:bg-blue-700 active:scale-95"
                  >
                    ↑
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center p-8 text-center border-t bg-amber-50">
                <div>
                  <div className="mb-1 text-xl text-amber-600">🔒 Replies disabled</div>
                  <p className="max-w-xs text-amber-700">
                    Guards cannot reply to Director, Admin, or General Manager.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bulk Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="w-full max-w-lg mx-4 overflow-hidden bg-white rounded-3xl">
            <div className="px-8 pt-8 pb-6">
              <h3 className="text-2xl font-bold">📢 Send Bulk Message</h3>
              <p className="mt-1 text-gray-500">
                To: <span className="font-semibold">{getBulkTargets(currentUser.role)}</span>
              </p>
              <textarea
                value={bulkMessageText}
                onChange={e => setBulkMessageText(e.target.value)}
                placeholder="Write your announcement here..."
                className="w-full h-48 p-6 mt-6 text-base border border-gray-200 outline-none resize-none rounded-3xl focus:border-blue-300"
              />
            </div>
            <div className="flex gap-4 p-5 border-t">
              <button 
                onClick={() => { setShowBulkModal(false); setBulkMessageText(''); }} 
                className="flex-1 py-5 font-medium text-gray-500 rounded-3xl hover:bg-gray-100"
              >
                Cancel
              </button>
              <button 
                onClick={sendBulkMessage} 
                className="flex-1 py-5 font-semibold text-white bg-blue-600 rounded-3xl hover:bg-blue-700"
              >
                SEND MESSAGE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Message;
