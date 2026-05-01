/**
 * ============================================================
 *  ChatPanel.jsx — Anonymous chat between two players
 * ============================================================
 */
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaGear, FaTriangleExclamation, FaBan, FaComment } from 'react-icons/fa6';
import useJourneyStore from '../../store/journeyStore';

export default function ChatPanel({ targetUserId, targetNickname, onClose }) {
  const chatMessages = useJourneyStore((s) => s.chatMessages);
  const sendMessage = useJourneyStore((s) => s.sendMessage);
  const joinChat = useJourneyStore((s) => s.joinChat);
  const user = useJourneyStore((s) => s.user);
  const reportUser = useJourneyStore((s) => s.reportUser);
  const blockUser = useJourneyStore((s) => s.blockUser);
  const [text, setText] = useState('');
  const [showActions, setShowActions] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (targetUserId) joinChat(targetUserId);
  }, [targetUserId, joinChat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || !targetUserId) return;
    sendMessage(targetUserId, trimmed);
    setText('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="flex flex-col h-[400px] bg-black/30 backdrop-blur-md rounded-xl border border-white/10 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
            {targetNickname?.[0]?.toUpperCase() || '?'}
          </div>
          <span className="text-white text-sm font-medium">{targetNickname || 'Chat'}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 text-xs transition-colors"
          >
            <FaGear />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 text-xs transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Safety Actions Dropdown */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-white/5 border-b border-white/10"
          >
            <div className="flex gap-2 p-2 text-xs">
              <button
                onClick={() => { reportUser(targetUserId, 'inappropriate'); setShowActions(false); }}
                className="flex-1 py-1.5 bg-yellow-500/20 text-yellow-300 rounded-lg hover:bg-yellow-500/30"
              >
                <FaTriangleExclamation className="inline mr-1" /> Report
              </button>
              <button
                onClick={() => { blockUser(targetUserId); onClose?.(); }}
                className="flex-1 py-1.5 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30"
              >
                <FaBan className="inline mr-1" /> Block
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {chatMessages.length === 0 && (
          <div className="text-center text-white/30 text-xs py-8">
            <p><FaComment className="inline mr-1" /> Chat is anonymous and auto-deleted</p>
            <p className="mt-1">Be respectful. Stay safe.</p>
          </div>
        )}
        {chatMessages.map((msg, i) => {
          const isMine = msg.fromUserId === user?.id;
          return (
            <motion.div
              key={msg.id || i}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`
                  max-w-[75%] px-3 py-2 rounded-2xl text-sm
                  ${isMine
                    ? 'bg-cyan-500/30 text-white rounded-br-sm'
                    : 'bg-white/10 text-white/90 rounded-bl-sm'
                  }
                `}
              >
                {msg.text}
                <div className={`text-[9px] mt-0.5 ${isMine ? 'text-cyan-200/40' : 'text-white/30'}`}>
                  {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 p-3 bg-white/5 border-t border-white/10">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message…"
          maxLength={500}
          className="flex-1 bg-white/10 text-white text-sm rounded-xl px-4 py-2 outline-none placeholder-white/30 focus:ring-1 focus:ring-cyan-500/50"
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleSend}
          disabled={!text.trim()}
          className="p-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 disabled:opacity-30 transition-colors"
        >
          ➤
        </motion.button>
      </div>
    </motion.div>
  );
}
