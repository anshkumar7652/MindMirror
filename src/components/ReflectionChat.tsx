import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { ReflectionMessage, JournalEntry } from '../types';
import { sanitizePayload } from '../lib/sanitize';
import { Send, Bot, User as UserIcon, Sparkles, Loader2, MessageSquare, AlertCircle } from 'lucide-react';

interface ReflectionChatProps {
  entry: JournalEntry;
}

const SUGGESTED_QUESTIONS = [
  'How can I reframe the negative feeling in this entry?',
  'What is the deeper lesson I should take from this?',
  'Can you help me design a 3-step action plan for this?',
  'What blind spots might I have missed in this situation?',
];

export const ReflectionChat: React.FC<ReflectionChatProps> = ({ entry }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ReflectionMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to real-time chat history in Firestore subcollection
  useEffect(() => {
    if (!user || !entry) return;

    const messagesColRef = collection(db, 'users', user.uid, 'conversations', entry.id, 'messages');
    const q = query(messagesColRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: ReflectionMessage[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as ReflectionMessage);
        });
        setMessages(list);
      },
      (err) => {
        console.error('Error fetching chat messages:', err);
        setError('Could not load prior conversation messages.');
      }
    );

    return () => unsubscribe();
  }, [user, entry]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend || inputMessage).trim();
    if (!messageContent || isSending || !user) return;

    setInputMessage('');
    setIsSending(true);
    setError(null);

    const now = new Date().toISOString();
    const userMsgId = `msg_${Date.now()}_u`;

    const userMessage: ReflectionMessage = {
      id: userMsgId,
      userId: user.uid,
      entryId: entry.id,
      role: 'user',
      content: messageContent,
      createdAt: now,
    };

    try {
      // 1. Save user message to Firestore
      const userDocRef = doc(db, 'users', user.uid, 'conversations', entry.id, 'messages', userMsgId);
      await setDoc(userDocRef, sanitizePayload(userMessage));

      // 2. Call Express Backend `/api/chat` with Gemini model fallback ladder
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journalContent: entry.content,
          entryTitle: entry.title,
          previousMessages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          newMessage: messageContent,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to receive AI response.');
      }

      const { reply } = await response.json();

      // 3. Save AI Assistant response to Firestore
      const aiMsgId = `msg_${Date.now() + 1}_ai`;
      const aiMessage: ReflectionMessage = {
        id: aiMsgId,
        userId: user.uid,
        entryId: entry.id,
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };

      const aiDocRef = doc(db, 'users', user.uid, 'conversations', entry.id, 'messages', aiMsgId);
      await setDoc(aiDocRef, sanitizePayload(aiMessage));
    } catch (err: any) {
      console.error('Chat error:', err);
      setError(err.message || 'Failed to send message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[520px] bg-stone-50 rounded-2xl border border-stone-200 overflow-hidden">
      {/* Chat Header */}
      <div className="p-3.5 bg-white border-b border-stone-200 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
              Dialogue with MindMirror
            </h4>
            <p className="text-[11px] text-stone-500">
              Reflect deeply on "{entry.title}"
            </p>
          </div>
        </div>

        <div className="text-[11px] text-stone-400 flex items-center space-x-1">
          <Sparkles className="w-3 h-3 text-amber-600" />
          <span>Gemini-Powered</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
        {/* Initial prompt banner if no messages */}
        {messages.length === 0 && (
          <div className="text-center py-6 px-4">
            <div className="w-10 h-10 rounded-full bg-amber-100/70 text-amber-800 mx-auto flex items-center justify-center mb-3">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-stone-800">
              Start a reflective conversation
            </p>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              Ask questions about your entry, brainstorm solutions, or explore deeper emotional layers with MindMirror.
            </p>

            {/* Quick suggested chips */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="text-xs text-left p-2 rounded-lg bg-white border border-stone-200 text-stone-700 hover:bg-amber-50 hover:border-amber-300 transition-colors shadow-2xs"
                >
                  "{q}"
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Render Conversation Messages */}
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start space-x-2.5 ${isUser ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                  isUser ? 'bg-stone-800 text-stone-100' : 'bg-amber-600 text-white'
                }`}
              >
                {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-stone-900 text-stone-100 rounded-tr-xs'
                    : 'bg-white text-stone-800 border border-stone-200/80 rounded-tl-xs shadow-2xs whitespace-pre-wrap'
                }`}
              >
                {msg.content}
                <div
                  className={`mt-1 text-[9px] ${
                    isUser ? 'text-stone-400 text-right' : 'text-stone-400 text-left'
                  }`}
                >
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}

        {/* AI Typing indicator */}
        {isSending && (
          <div className="flex items-start space-x-2.5">
            <div className="w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 text-xs">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-white text-stone-600 border border-stone-200 rounded-2xl rounded-tl-xs px-4 py-3 shadow-2xs flex items-center space-x-2 text-xs">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
              <span>MindMirror is reflecting...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Bar */}
      <div className="p-3 bg-white border-t border-stone-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2"
        >
          <input
            id="reflection-chat-input"
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask MindMirror a question about this entry..."
            disabled={isSending}
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-500/20"
          />
          <button
            id="reflection-chat-send-btn"
            type="submit"
            disabled={isSending || !inputMessage.trim()}
            className="p-2.5 rounded-xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
