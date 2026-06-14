import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../config/api';

const Message = () => {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  // ==================== STATE ====================
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState(null);

  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState({});
  const [newMessageText, setNewMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [bulkMessageText, setBulkMessageText] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ==================== FETCH USERS ====================
  const fetchUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      setUsersError(null);
      const data = await userApi.getAllUsersAndClients();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setUsersError(
        err.message?.includes('404')
          ? "Backend routes not found. Please check your API."
          : "Failed to load contacts. Please ensure backend is running."
      );
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchUsers();
  }, [user, fetchUsers]);

  // ==================== ROLE LOGIC ====================
  const allowedRecipientRoles = useMemo(() => {
    const allRoles = [
      'director', 'operational_manager', 'general_manager', 'supervisor',
      'guard', 'receptionist', 'client', 'hr', 'accountant', 'admin'
    ];

    const roleRules = {
      director: allRoles,
      general_manager: allRoles,
      admin: allRoles,
      operational_manager: ['guard', 'supervisor'],
      guard: ['supervisor', 'operational_manager'],
      receptionist: allRoles.filter(r => !['guard', 'client'].includes(r)),
      client: ['director', 'guard', 'general_manager', 'accountant'],
      hr: allRoles.filter(r => r !== 'guard'),
      accountant: allRoles,
      supervisor: ['guard', 'operational_manager'],
    };

    return roleRules[user?.role] || [];
  }, [user?.role]);

  const allowedContacts = useMemo(() => {
    return users.filter(u => u.id !== user?.id && allowedRecipientRoles.includes(u.role));
  }, [users, user?.id, allowedRecipientRoles]);

  const canUseBulkMessage = useMemo(() => 
    ['director', 'admin', 'hr', 'supervisor'].includes(user?.role), 
    [user?.role]
  );

  const bulkTargetLabel = useMemo(() => {
    if (['director', 'admin', 'hr'].includes(user?.role)) return 'ALL USERS';
    if (user?.role === 'supervisor') return 'ALL GUARDS ONLY';
    return '';
  }, [user?.role]);

  const canReplyTo = useCallback((partnerRole) => {
    if (user?.role !== 'guard') return true;
    return !['director', 'admin', 'general_manager'].includes(partnerRole);
  }, [user?.role]);

  // ==================== PERSISTENCE & SCROLL ====================
  useEffect(() => {
    const saved = localStorage.getItem('chatMessages');
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load saved messages');
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedChat, scrollToBottom]);

  // Fake notification
  useEffect(() => {
    const timer = setTimeout(() => {
      setNotifications([{
        id: Date.now(),
        sender: 'System',
        message: 'New announcement for all staff'
      }]);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  // ==================== MESSAGE HANDLERS ====================
  const sendMessage = useCallback(async (text, recipientId) => {
    if (!text?.trim() || !recipientId || isSending) return;

    setIsSending(true);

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
    setIsSending(false);
    inputRef.current?.focus();
  }, [user?.id, isSending]);

  const sendBulkMessage = useCallback(() => {
    if (!bulkMessageText.trim()) return;

    setNotifications(prev => [...prev, {
      id: Date.now(),
      sender: 'System',
      message: `✅ Bulk message sent to ${bulkTargetLabel}`
    }]);

    setBulkMessageText('');
    setShowBulkModal(false);
  }, [bulkMessageText, bulkTargetLabel]);

  const clearChat = useCallback(() => {
    if (!selectedChat) return;
    if (!confirm(`Clear all messages with ${selectedChat.name}?`)) return;

    setMessages(prev => {
      const updated = { ...prev };
      delete updated[selectedChat.id];
      return updated;
    });
  }, [selectedChat]);

  // ==================== LOADING STATES ====================
  if (authLoading || loadingUsers) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-6 border-4 border-blue-600 rounded-full border-t-transparent animate-spin" />
          <p className="mt-4 text-gray-600">Loading contacts...</p>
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

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50 md:flex-row">
      {/* SIDEBAR */}
      <div className="flex flex-col w-full bg-white border-r border-gray-200 shadow-sm md:w-80">
        {/* Header */}
        <div className="p-5 border-b">
          <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center justify-center w-10 h-10 text-lg font-semibold text-white bg-blue-600 rounded-2xl">
              {user.name?.[0] || '?'}
            </div>
            <div>
              <div className="font-semibold">{user.name}</div>
              <div className="text-xs capitalize text-emerald-600">
                {user.role?.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="p-5 border-b">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-700">Notifications</h2>
            <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full font-medium">
              {notifications.length}
            </span>
          </div>
          <div className="space-y-2 overflow-auto text-sm max-h-52">
            {notifications.length === 0 ? (
              <p className="py-2 text-xs italic text-gray-400">No new notifications</p>
            ) : (
              notifications.map(notif => (
                <div key={notif.id} className="p-3 border border-gray-100 bg-gray-50 rounded-2xl">
                  <div className="font-medium text-blue-700">{notif.sender}</div>
                  <div className="mt-1 text-xs text-gray-600">{notif.message}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Contacts */}
        <div className="flex-1 p-5 overflow-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-700">Contacts</h2>
            <span className="text-xs text-gray-400">{allowedContacts.length} visible</span>
          </div>

          {usersError ? (
            <div className="py-12 text-center">
              <p className="mb-4 text-red-600">{usersError}</p>
              <button
                onClick={fetchUsers}
                className="px-6 py-3 font-medium text-white transition bg-blue-600 hover:bg-blue-700 rounded-2xl"
              >
                Retry Loading
              </button>
            </div>
          ) : allowedContacts.length === 0 ? (
            <p className="py-10 italic text-center text-gray-500">
              No contacts available for your role.
            </p>
          ) : (
            allowedContacts.map(contact => (
              <div
                key={contact.id}
                onClick={() => setSelectedChat(contact)}
                className={`flex items-center gap-3 p-3 mb-2 rounded-2xl cursor-pointer transition-all hover:bg-blue-50 ${
                  selectedChat?.id === contact.id ? 'bg-blue-50 border border-blue-200' : ''
                }`}
              >
                <div className="flex items-center justify-center text-sm font-medium text-white w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl">
                  {contact.name?.[0] || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{contact.name}</div>
                  <div className="text-xs text-gray-500 capitalize">{contact.role?.replace('_', ' ')}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {canUseBulkMessage && (
          <div className="p-5 border-t">
            <button
              onClick={() => setShowBulkModal(true)}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-3xl shadow-lg transition-all active:scale-[0.985]"
            >
              📢 Send Bulk Message
            </button>
          </div>
        )}
      </div>

      {/* MAIN CHAT AREA */}
      <div className="flex flex-col flex-1 min-h-0">
        {!selectedChat ? (
          <div className="flex flex-col items-center justify-center flex-1 px-6 text-center">
            <div className="mb-6 text-7xl">💬</div>
            <h3 className="mb-2 text-2xl font-semibold text-gray-800">Welcome to Messages</h3>
            <p className="max-w-xs text-gray-500">Select a contact on the left to start chatting</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between flex-shrink-0 h-16 px-6 bg-white border-b">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center text-lg font-medium text-white w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl">
                  {selectedChat.name?.[0] || '?'}
                </div>
                <div>
                  <div className="text-lg font-semibold">{selectedChat.name}</div>
                  <div className="flex items-center text-emerald-500 text-xs gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </div>
                </div>
              </div>

              <button
                onClick={clearChat}
                className="px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 rounded-xl"
              >
                Clear Chat
              </button>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto p-6 bg-[radial-gradient(#f8fafc_1px,#f1f5f9_1px)] bg-[length:4px_4px] space-y-6">
              {messages[selectedChat.id]?.length > 0 ? (
                messages[selectedChat.id].map((msg) => {
                  const isMine = msg.senderId === user.id;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] md:max-w-md px-5 py-3.5 rounded-3xl ${
                          isMine
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-white shadow-sm rounded-bl-none border border-gray-100'
                        }`}
                      >
                        <p className="text-[15.2px] leading-relaxed">{msg.text}</p>
                        <div className={`text-right mt-1.5 text-[10px] opacity-75 ${isMine ? 'text-blue-200' : 'text-gray-400'}`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-12 text-gray-400">
                  <div className="mb-4 text-6xl">💬</div>
                  <p className="text-center">No messages yet.<br />Start the conversation!</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            {canReplyTo(selectedChat.role) ? (
              <div className="flex-shrink-0 p-5 bg-white border-t">
                <div className="flex gap-3">
                  <input
                    ref={inputRef}
                    type="text"
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-6 py-4 text-base border border-gray-200 outline-none focus:border-blue-400 rounded-3xl"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(newMessageText, selectedChat.id);
                      }
                    }}
                    disabled={isSending}
                  />
                  <button
                    onClick={() => sendMessage(newMessageText, selectedChat.id)}
                    disabled={!newMessageText.trim() || isSending}
                    className="flex items-center justify-center text-2xl text-white transition-all bg-blue-600 w-14 h-14 hover:bg-blue-700 disabled:bg-blue-400 rounded-3xl active:scale-95"
                  >
                    ↑
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center border-t bg-amber-50">
                <div className="mb-2 text-2xl">🔒</div>
                <p className="font-medium text-amber-700">Replies are disabled for this contact</p>
                <p className="mt-1 text-sm text-amber-600">
                  Guards cannot reply to Director, Admin, or General Manager.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bulk Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-lg overflow-hidden bg-white rounded-3xl">
            <div className="p-8">
              <h3 className="text-2xl font-bold">Send Bulk Message</h3>
              <p className="mt-1 text-gray-500">
                To: <span className="font-semibold">{bulkTargetLabel}</span>
              </p>

              <textarea
                value={bulkMessageText}
                onChange={(e) => setBulkMessageText(e.target.value)}
                placeholder="Write your announcement here..."
                className="w-full h-48 p-5 mt-6 border border-gray-200 outline-none resize-y rounded-3xl focus:border-blue-400"
              />
            </div>

            <div className="flex gap-4 p-5 border-t">
              <button
                onClick={() => {
                  setShowBulkModal(false);
                  setBulkMessageText('');
                }}
                className="flex-1 py-5 font-medium text-gray-600 transition hover:bg-gray-100 rounded-3xl"
              >
                Cancel
              </button>
              <button
                onClick={sendBulkMessage}
                disabled={!bulkMessageText.trim()}
                className="flex-1 py-5 font-semibold text-white transition bg-blue-600 rounded-3xl hover:bg-blue-700 disabled:opacity-60"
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