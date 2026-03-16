'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import type { Conversation, Message } from '@/types'
import { formatDate } from '@/lib/core/utils'

function IconSend(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  )
}

function IconBack(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Avatar({ user, size = 'md' }: { user?: { display_name?: string; username?: string; avatar_url?: string }; size?: 'sm' | 'md' }) {
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'
  const label = (user?.display_name || user?.username || 'U')[0].toUpperCase()
  return user?.avatar_url ? (
    <img src={user.avatar_url} alt={label} className={`${sizeClass} rounded-full object-cover flex-shrink-0`} />
  ) : (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-semibold flex-shrink-0`}>
      {label}
    </div>
  )
}

export default function MessagesPage() {
  const searchParams = useSearchParams()
  const withUserId = searchParams.get('with')

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingConvs, setLoadingConvs] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [showThread, setShowThread] = useState(false) // mobile: show thread vs list

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations')
      const data = await res.json()
      setConversations(data.conversations ?? [])
    } catch (err) {
      console.error('Error fetching conversations:', err)
    }
  }, [])

  const fetchMessages = useCallback(async (convId: string) => {
    setLoadingMsgs(true)
    try {
      const res = await fetch(`/api/conversations/${convId}`)
      const data = await res.json()
      setMessages(data.messages ?? [])
    } catch (err) {
      console.error('Error fetching messages:', err)
    } finally {
      setLoadingMsgs(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    fetchConversations().finally(() => setLoadingConvs(false))
  }, [fetchConversations])

  // Handle ?with= param: create/get conversation then open it
  useEffect(() => {
    if (!withUserId) return
    fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientId: withUserId }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.conversation) {
          setSelectedConvId(data.conversation.id)
          setShowThread(true)
          fetchConversations()
        }
      })
      .catch((err) => console.error('Error opening DM:', err))
  }, [withUserId, fetchConversations])

  // Fetch messages when conversation selected
  useEffect(() => {
    if (!selectedConvId) return
    fetchMessages(selectedConvId)
  }, [selectedConvId, fetchMessages])

  // Poll conversations and messages every 10s
  useEffect(() => {
    pollingRef.current = setInterval(() => {
      void fetchConversations()
      if (selectedConvId) void fetchMessages(selectedConvId)
    }, 10000)
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [fetchConversations, fetchMessages, selectedConvId])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSelectConversation = (convId: string) => {
    setSelectedConvId(convId)
    setShowThread(true)
  }

  const handleSend = async () => {
    if (!selectedConvId || !newMessage.trim() || sending) return
    setSending(true)
    const content = newMessage.trim()
    setNewMessage('')
    try {
      await fetch(`/api/conversations/${selectedConvId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      await fetchMessages(selectedConvId)
      await fetchConversations()
    } catch (err) {
      console.error('Error sending message:', err)
      setNewMessage(content)
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  const selectedConv = conversations.find((c) => c.id === selectedConvId)

  return (
    <div className="min-h-screen py-4 px-0 md:px-4">
      <div className="max-w-[1200px] mx-auto h-[calc(100vh-5rem)] flex rounded-2xl overflow-hidden border border-[#2d2d2d] bg-[#111]">

        {/* Left: Conversation list */}
        <aside className={`${showThread ? 'hidden' : 'flex'} md:flex flex-col w-full md:w-80 lg:w-96 border-r border-[#2d2d2d] flex-shrink-0`}>
          <div className="px-4 py-4 border-b border-[#2d2d2d]">
            <h1 className="text-lg font-bold text-white">Messages</h1>
          </div>

          {loadingConvs ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-r-transparent" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
              <p className="text-sm text-gray-500">
                No messages yet. Visit a creator profile to send them a message.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {conversations.map((conv) => {
                const isSelected = conv.id === selectedConvId
                return (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#1a1a1a] transition-colors border-b border-[#1e1e1e] ${
                      isSelected ? 'bg-[#1a1a1a]' : ''
                    }`}
                  >
                    <Avatar user={conv.other_user} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-white truncate">
                          {conv.other_user?.display_name || conv.other_user?.username || 'Unknown'}
                        </span>
                        {(conv.unread_count ?? 0) > 0 && (
                          <span className="ml-2 flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-pink-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      {conv.last_message && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">{conv.last_message}</p>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </aside>

        {/* Right: Message thread */}
        <div className={`${showThread ? 'flex' : 'hidden'} md:flex flex-1 flex-col min-w-0`}>
          {selectedConvId && selectedConv ? (
            <>
              {/* Thread header */}
              <div className="px-4 py-3 border-b border-[#2d2d2d] flex items-center gap-3">
                <button
                  onClick={() => setShowThread(false)}
                  className="md:hidden w-8 h-8 flex items-center justify-center rounded-xl hover:bg-[#1a1a1a] transition-colors text-gray-400"
                >
                  <IconBack className="w-5 h-5" />
                </button>
                <Avatar user={selectedConv.other_user} size="sm" />
                <span className="font-semibold text-sm text-white">
                  {selectedConv.other_user?.display_name || selectedConv.other_user?.username || 'Unknown'}
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2">
                {loadingMsgs ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-r-transparent" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-sm text-gray-500">
                    No messages yet. Say hello!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id !== selectedConv.other_user?.id
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] ${isMe ? 'order-last' : ''}`}>
                          <div
                            className={`px-3 py-2 rounded-2xl text-sm break-words ${
                              isMe
                                ? 'bg-pink-500 text-white rounded-br-sm'
                                : 'bg-[#2a2a2a] text-gray-100 rounded-bl-sm'
                            }`}
                          >
                            {msg.content}
                          </div>
                          <p className={`text-[10px] text-gray-600 mt-0.5 ${isMe ? 'text-right' : 'text-left'}`}>
                            {formatDate(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="px-4 py-3 border-t border-[#2d2d2d] flex items-end gap-2">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  rows={1}
                  className="flex-1 resize-none bg-[#1a1a1a] border border-[#2d2d2d] rounded-xl px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-pink-500/50 transition-colors max-h-32 overflow-y-auto"
                />
                <button
                  onClick={() => void handleSend()}
                  disabled={!newMessage.trim() || sending}
                  className="w-9 h-9 flex-shrink-0 rounded-xl bg-pink-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all"
                >
                  <IconSend className="w-4 h-4 text-white" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
              Select a conversation to start messaging
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
