import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { JournalEntry, ActionItem } from '../types';
import { ReflectionChat } from './ReflectionChat';
import { db } from '../lib/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import {
  X,
  Sparkles,
  Calendar,
  Tag,
  CheckCircle2,
  Brain,
  MessageSquare,
  Trash2,
  Flame,
  Zap,
  Coffee,
} from 'lucide-react';

interface EntryDetailModalProps {
  entry: JournalEntry;
  onClose: () => void;
  onEntryDeleted: (entryId: string) => void;
}

export const EntryDetailModal: React.FC<EntryDetailModalProps> = ({
  entry,
  onClose,
  onEntryDeleted,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'reflection' | 'chat'>('reflection');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const formattedDate = new Date(entry.createdAt).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleDelete = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      const entryRef = doc(db, 'users', user.uid, 'entries', entry.id);
      await deleteDoc(entryRef);
      onEntryDeleted(entry.id);
      onClose();
    } catch (err) {
      console.error('Failed to delete entry:', err);
      alert('Failed to delete entry. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const sentimentScore = entry.sentiment?.score ?? 7;
  const sentimentScoreColor =
    sentimentScore >= 8
      ? 'bg-emerald-500 text-white'
      : sentimentScore >= 5
      ? 'bg-amber-500 text-white'
      : 'bg-rose-500 text-white';

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-stone-200 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Modal Top Bar */}
        <div className="p-5 sm:p-6 border-b border-stone-200 flex items-start justify-between bg-stone-50/70">
          <div className="flex-1 pr-4">
            <div className="flex items-center space-x-2 text-xs text-stone-500 mb-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formattedDate}</span>
              {entry.promptUsed && (
                <>
                  <span>•</span>
                  <span className="text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded text-[11px] font-medium">
                    Prompt Guided
                  </span>
                </>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold font-display text-stone-900 leading-snug">
              {entry.title}
            </h2>

            {/* Tags */}
            {entry.tags && entry.tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {entry.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center text-[11px] font-medium bg-stone-100 text-stone-600 px-2.5 py-0.5 rounded-full border border-stone-200"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-colors shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-6 border-b border-stone-200 bg-white flex items-center justify-between">
          <div className="flex space-x-6">
            <button
              onClick={() => setActiveTab('reflection')}
              className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center space-x-2 transition-all ${
                activeTab === 'reflection'
                  ? 'border-amber-600 text-amber-900'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Brain className="w-4 h-4 text-amber-600" />
              <span>Reflection & Insights</span>
            </button>

            <button
              onClick={() => setActiveTab('chat')}
              className={`py-3 text-xs sm:text-sm font-semibold border-b-2 flex items-center space-x-2 transition-all ${
                activeTab === 'chat'
                  ? 'border-amber-600 text-amber-900'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-amber-600" />
              <span>Dialogue with MindMirror</span>
            </button>
          </div>

          <div className="flex items-center">
            {showConfirmDelete ? (
              <div className="flex items-center space-x-2">
                <span className="text-xs text-rose-700 font-medium">Delete permanently?</span>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
                <button
                  onClick={() => setShowConfirmDelete(false)}
                  className="px-2 py-1 text-xs text-stone-500 hover:text-stone-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowConfirmDelete(true)}
                className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="Delete Entry"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'reflection' ? (
            <div className="space-y-6">
              {/* Original Journal Text */}
              <div className="bg-stone-50/80 p-5 rounded-2xl border border-stone-200/80">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Your Raw Reflection
                </h3>
                <p className="text-stone-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-normal">
                  {entry.content}
                </p>
              </div>

              {/* Sentiment & Tone Metrics Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex items-center space-x-3">
                  <span className="text-3xl">{entry.sentiment?.emoji || '😌'}</span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Emotional Tone
                    </p>
                    <p className="text-sm font-bold text-stone-900">
                      {entry.sentiment?.label || 'Reflective'}
                    </p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex items-center space-x-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base ${sentimentScoreColor}`}
                  >
                    {sentimentScore}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Sentiment Index
                    </p>
                    <p className="text-xs text-stone-600">
                      Scale 1 (Low) to 10 (Peak)
                    </p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-semibold text-xs">
                    <Zap className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Energy State
                    </p>
                    <p className="text-sm font-bold text-stone-900">
                      {entry.sentiment?.energyLevel || 'Moderate'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dominant Emotions Pills */}
              {entry.sentiment?.dominantEmotions && entry.sentiment.dominantEmotions.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
                    Dominant Emotions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {entry.sentiment.dominantEmotions.map((emotion, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200"
                      >
                        {emotion}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Empathetic Reflection */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-amber-50/30 border border-amber-200 shadow-xs">
                <div className="flex items-center space-x-2 text-amber-900 text-xs font-bold uppercase tracking-wider mb-3">
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span>MindMirror's Empathetic Reflection</span>
                </div>
                <div className="text-stone-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                  {entry.aiReflection}
                </div>
                {entry.sentiment?.summary && (
                  <p className="mt-4 pt-3 border-t border-amber-200/60 text-xs italic text-stone-600">
                    "{entry.sentiment.summary}"
                  </p>
                )}
              </div>

              {/* Extracted Action Items */}
              {entry.actionItems && entry.actionItems.length > 0 && (
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                  <div className="flex items-center space-x-2 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Extracted Action Items & Micro-Goals</span>
                  </div>
                  <ul className="space-y-2">
                    {entry.actionItems.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start space-x-2.5 text-xs sm:text-sm text-stone-800 bg-emerald-50/40 p-2.5 rounded-xl border border-emerald-100"
                      >
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="flex-1 font-medium">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <ReflectionChat entry={entry} />
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center space-x-2">
            <span>Isolated Firestore Storage</span>
            <span>•</span>
            <span>ID: {entry.id.substring(0, 16)}...</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
