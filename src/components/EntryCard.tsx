import React from 'react';
import { JournalEntry } from '../types';
import { Sparkles, Calendar, ArrowRight, MessageSquare, CheckSquare, Tag } from 'lucide-react';

interface EntryCardProps {
  entry: JournalEntry;
  onOpenDetail: (entry: JournalEntry) => void;
}

export const EntryCard: React.FC<EntryCardProps> = ({ entry, onOpenDetail }) => {
  const formattedDate = new Date(entry.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = new Date(entry.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const sentimentScore = entry.sentiment?.score ?? 7;
  const sentimentScoreBadge =
    sentimentScore >= 8
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : sentimentScore >= 5
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : 'bg-rose-100 text-rose-800 border-rose-200';

  return (
    <div
      onClick={() => onOpenDetail(entry)}
      className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6 hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group flex flex-col justify-between"
    >
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center space-x-2 text-xs text-stone-500">
            <Calendar className="w-3.5 h-3.5" />
            <span className="font-medium">{formattedDate}</span>
            <span>•</span>
            <span>{formattedTime}</span>
          </div>

          {/* Sentiment Badge */}
          <div className="flex items-center space-x-1.5">
            <span className="text-xl" title={entry.sentiment?.label || 'Mood'}>
              {entry.sentiment?.emoji || '😌'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${sentimentScoreBadge}`}
            >
              {sentimentScore}/10
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold font-display text-stone-900 group-hover:text-amber-800 transition-colors line-clamp-1">
          {entry.title}
        </h3>

        {/* Emotional Label */}
        {entry.sentiment?.label && (
          <p className="text-xs font-medium text-amber-700 mt-1">
            Tone: {entry.sentiment.label}
          </p>
        )}

        {/* Snippet of User Entry */}
        <p className="mt-2.5 text-xs sm:text-sm text-stone-600 line-clamp-3 leading-relaxed font-normal">
          {entry.content}
        </p>

        {/* AI Reflection Highlight Quote */}
        {entry.aiReflection && (
          <div className="mt-3.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200/60 text-xs text-stone-700 italic line-clamp-2">
            <span className="font-semibold text-amber-900 not-italic mr-1">MindMirror:</span>
            "{entry.aiReflection}"
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="mt-5 pt-3.5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
        <div className="flex items-center space-x-3">
          {entry.actionItems && entry.actionItems.length > 0 && (
            <span className="flex items-center space-x-1 text-emerald-700 font-medium">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{entry.actionItems.length} goals</span>
            </span>
          )}

          {entry.tags && entry.tags.length > 0 && (
            <span className="text-stone-400 hidden sm:inline">
              #{entry.tags[0]} {entry.tags.length > 1 ? `+${entry.tags.length - 1}` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-1 text-amber-700 font-semibold group-hover:translate-x-1 transition-transform">
          <span>Reflect</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
