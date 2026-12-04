'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { motion } from 'framer-motion';
import { showToast } from '@/lib/toast';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Send,
  MessageSquare,
  CheckCircle2,
  
  
  
} from 'lucide-react';
import { getInitials, formatRelativeTime } from '@/lib/utils';

function MessagesContent() {
  const { user, authLoading } = useAuth();
  const searchParams = useSearchParams();
  const targetUserId = searchParams ? searchParams.get('userId') : null;
  const targetConvId = searchParams ? searchParams.get('conversation') : null;

  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selectedContactId, setSelectedContactId] = useState('');
  const [activeConvId, setActiveConvId] = useState(targetConvId);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageError, setMessageError] = useState('');

  const messagesEndRef = useRef(null);
  const lastMessageCountRef = useRef(0);

  const loadConversations = async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      // If targetUserId is provided, get or create conversation first
      if (targetUserId && targetUserId !== user.id) {
        const initRes = await fetch('/api/conversations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user.id,
          },
          body: JSON.stringify({ recipientId: targetUserId }),
        });

        const initData = await initRes.json();

        if (initData.success && initData.data?.conversation) {
          setActiveConvId(initData.data.conversation.id);
        } else {
          setMessageError(initData.error || 'Could not open conversation.');
        }
      }

      const [res, contactsRes] = await Promise.all([
        fetch('/api/conversations', {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        }),
        fetch('/api/conversations?contacts=true', {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        }),
      ]);

      const [data, contactsData] = await Promise.all([res.json(), contactsRes.json()]);

      if (contactsData.success && Array.isArray(contactsData.data?.contacts)) {
        setContacts(contactsData.data.contacts);
      }

      if (data.success && Array.isArray(data.data?.conversations)) {
        setConversations(data.data.conversations);

        if (
          !activeConvId &&
          !targetConvId &&
          !targetUserId &&
          data.data.conversations.length > 0
        ) {
          setActiveConvId(data.data.conversations[0].id);
        }
      } else if (!data.success) {
        setMessageError(data.error || 'Could not load conversations.');
      }
    } catch (e) {
      console.error(e);
      setMessageError(e?.message || 'Could not load conversations.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartConversation = async (recipientId) => {
    if (!user || !recipientId) return;
    setSelectedContactId('');
    setMessageError('');
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ recipientId }),
      });
      const data = await res.json();
      if (data.success && data.data?.conversation) {
        await loadConversations();
        setActiveConvId(data.data.conversation.id);
      } else {
        setMessageError(data.error || 'Could not start conversation.');
      }
    } catch (e) {
      setMessageError(e?.message || 'Could not start conversation.');
    }
  };

  const loadMessages = async (convId) => {
    if (!user || !convId) return;

    try {
      const res = await fetch(
        `/api/messages?conversationId=${encodeURIComponent(convId)}`,
        {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        }
      );

      const data = await res.json();

      if (data.success && Array.isArray(data.data?.messages)) {
        setMessageError('');
        const nextMessages = data.data.messages;
        const shouldScroll = nextMessages.length > lastMessageCountRef.current;
        lastMessageCountRef.current = nextMessages.length;
        setMessages(nextMessages);

        if (shouldScroll) {
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }
      } else {
        setMessageError(data.error || 'This conversation is unavailable.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (targetConvId) {
      setActiveConvId(targetConvId);
    }
  }, [targetConvId]);

  useEffect(() => {
    loadConversations();
  }, [authLoading, user?.id, targetUserId]);

  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/conversations', {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        });

        const result = await response.json();

        if (
          result.success &&
          Array.isArray(result.data?.conversations)
        ) {
          setConversations(result.data.conversations);
        }
      } catch (cause) {
        console.error('Could not refresh conversations:', cause);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [user?.id]);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);

      const interval = setInterval(
        () => loadMessages(activeConvId),
        4000
      );

      return () => clearInterval(interval);
    }
  }, [activeConvId, user]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!user || !activeConvId || !newMessage.trim()) return;

    const currentConv = conversations.find(
      (c) => c.id === activeConvId
    );

    if (!currentConv) return;

    setSending(true);

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          conversationId: activeConvId,
          receiverId: currentConv.otherUser.id,
          content: newMessage.trim(),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setNewMessage('');
        setMessageError('');
        showToast('Message sent', 'success');

        await Promise.all([
          loadMessages(activeConvId),
          loadConversations(),
        ]);
      } else {
        setMessageError(
          data.error || 'Message could not be sent.'
        );
      }
    } catch (e) {
      console.error(e);
      setMessageError(e?.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find(
    (c) => c.id === activeConvId
  );

  if (authLoading || loading) {
    return (
      <div className="p-12 text-center text-xs text-muted">
        Loading messages...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <MessageSquare className="w-10 h-10 text-primary mx-auto" />
        <h2 className="text-lg font-bold text-foreground">Sign in to view messages</h2>
        <p className="text-xs text-muted">Connect with campus clients and student freelancers in real time.</p>
        <Link href="/sign-in" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-hover">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-140px)] min-h-[500px]">
      <div className="bg-white rounded-3xl border border-border shadow-soft h-full flex overflow-hidden">

        {/* Left Sidebar: Conversations List */}
        <div className="w-80 border-r border-border flex flex-col bg-slate-50/50">
          <div className="p-4 border-b border-border space-y-3">
            <div>
              <h2 className="font-extrabold text-base text-foreground">
                Messages
              </h2>
              <p className="text-xs text-muted">
                Campus chat & project discussions
              </p>
            </div>
            {contacts.length > 0 && (
              <select
                value={selectedContactId}
                onChange={(e) => handleStartConversation(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-white text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">+ Start new chat with member...</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name} ({contact.role})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted">
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted">
                No active conversations yet. Reach out to students or clients from gig pages.
              </div>
            ) : (
              conversations.map((c) => (
                <motion.button
                  key={c.id}
                  onClick={() => setActiveConvId(c.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full text-left p-4 hover:bg-slate-100/70 transition-colors flex items-start space-x-3 ${
                    activeConvId === c.id ? 'bg-primary-50/60' : ''
                  }`}
                >
                  {/* User Avatar */}
                  <div className="w-10 h-10 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0 overflow-hidden">
                    {c.otherUser?.avatarUrl ? (
                      <img
                        src={c.otherUser.avatarUrl}
                        alt={c.otherUser.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(c.otherUser?.name || 'CC')
                    )}
                  </div>

                  {/* Conversation Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-foreground truncate block">
                        {c.otherUser?.name}
                      </span>

                      {c.lastMessage && (
                        <span className="text-[10px] text-muted flex-shrink-0 ml-1">
                          {formatRelativeTime(c.lastMessageAt)}
                        </span>
                      )}

                      {c.unreadCount > 0 && (
                        <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-muted truncate mt-0.5">
                      {c.lastMessage?.content || 'Started a conversation'}
                    </p>
                  </div>
                </motion.button>
              ))
            )}
          </div>
        </div>

        {/* Right Pane: Chat Window */}
        <div className="flex-1 flex flex-col bg-white">
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border flex items-center justify-between bg-white">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-xs overflow-hidden">
                    {activeConv.otherUser?.avatarUrl ? (
                      <img
                        src={activeConv.otherUser.avatarUrl}
                        alt={activeConv.otherUser.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(
                        activeConv.otherUser?.name || 'CC'
                      )
                    )}
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5">
                      <h3 className="font-bold text-sm text-foreground">
                        {activeConv.otherUser?.name}
                      </h3>
                      <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    </div>

                    <span className="text-[11px] text-muted block">
                      {activeConv.otherUser?.university}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/freelancers/${activeConv.otherUser?.id}`}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View Profile
                </Link>
              </div>

              {/* Message Bubbles History */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/30">
                {messages.map((m) => {
                  const isSender = m.senderId === user?.id;

                  return (
                    <motion.div
                      key={m.id}
                      className={`flex flex-col ${
                        isSender ? 'items-end' : 'items-start'
                      }`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div
                        className={`max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                          isSender
                            ? 'bg-primary text-white rounded-br-none'
                            : 'bg-white border border-border text-foreground rounded-bl-none'
                        }`}
                      >
                        {m.content}
                      </div>

                      <span className="text-[10px] text-muted mt-1 px-1">
                        {formatRelativeTime(m.createdAt)}
                      </span>
                    </motion.div>
                  );
                })}

                <div ref={messagesEndRef} />
              </div>

              {/* Error Message */}
              {messageError && (
                <p
                  role="alert"
                  className="px-4 pt-2 text-xs text-error"
                >
                  {messageError}
                </p>
              )}

              {/* Message Input Box */}
              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-border flex items-center space-x-2"
              >
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />

                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm disabled:opacity-50 transition-all flex items-center space-x-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted">
              <MessageSquare className="w-12 h-12 text-slate-200 mb-3" />

              <h3 className="font-bold text-base text-foreground">
                Select a Conversation
              </h3>

              <p className="text-xs text-muted max-w-sm mt-1">
                Choose a contact from the list or browse campus freelancers and gigs to start communicating.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-muted">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
