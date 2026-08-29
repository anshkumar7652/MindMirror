import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { JournalEntry, WeeklyDigest } from '../types';
import { db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { sanitizePayload } from '../lib/sanitize';
import {
  X,
  Sparkles,
  Calendar,
  RefreshCw,
  Award,
  CheckCircle,
  Lightbulb,
  Heart,
  Quote,
  Copy,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface WeeklyDigestModalProps {
  entries: JournalEntry[];
  onClose: () => void;
  onOpenNewEntry?: () => void;
}

export const WeeklyDigestModal: React.FC<WeeklyDigestModalProps> = ({
  entries,
  onClose,
  onOpenNewEntry,
}) => {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [digest, setDigest] = useState<WeeklyDigest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Filter entries from the past 7 days (or use up to 10 latest entries)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentEntries = entries.filter(
    (e) => new Date(e.createdAt).getTime() >= sevenDaysAgo.getTime()
  );
  const targetEntries = recentEntries.length > 0 ? recentEntries : entries.slice(0, 7);

  const handleGenerateDigest = async () => {
    if (!user) return;
    if (targetEntries.length === 0) {
      setError('You need at least one journal entry to synthesize a Weekly AI Digest.');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: targetEntries.map((e) => ({
            date: new Date(e.createdAt).toLocaleDateString(),
            title: e.title,
            content: e.content,
            sentiment: e.sentiment,
            tags: e.tags,
          })),
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to generate weekly digest.');
      }

      const { data } = await response.json();
      const digestId = `digest_${Date.now()}`;
      const nowIso = new Date().toISOString();

      const newDigest: WeeklyDigest = {
        id: digestId,
        userId: user.uid,
        startDate: targetEntries[targetEntries.length - 1]?.createdAt || nowIso,
        endDate: targetEntries[0]?.createdAt || nowIso,
        entryCount: targetEntries.length,
        overallMoodEmoji: data.overallMoodEmoji || '🌱',
        sentimentAverage: parseFloat(
          (
            targetEntries.reduce((a, b) => a + (b.sentiment?.score ?? 7), 0) /
            targetEntries.length
          ).toFixed(1)
        ),
        themes: Array.isArray(data.themes) ? data.themes : [],
        breakthroughs: Array.isArray(data.breakthroughs) ? data.breakthroughs : [],
        emotionalArcSummary: data.emotionalArcSummary || '',
        weeklyAdvice: data.weeklyAdvice || '',
        affirmation: data.affirmation || 'I trust my journey and celebrate my ongoing growth.',
        createdAt: nowIso,
      };

      // Persist to Cloud Firestore subcollection `users/{userId}/digests`
      const digestDocRef = doc(db, 'users', user.uid, 'digests', digestId);
      await setDoc(
        digestDocRef,
        sanitizePayload({
          ...newDigest,
          serverTimestamp: serverTimestamp(),
        })
      );

      setDigest(newDigest);

      try {
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error('Failed to generate weekly digest:', err);
      setError(err.message || 'Error communicating with Gemini.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyText = () => {
    if (!digest) return;
    const textToCopy = `Weekly AI Reflection Digest
Holistic Mood: ${digest.overallMoodEmoji} (Avg Sentiment: ${digest.sentimentAverage}/10)

Themes:
${digest.themes.map((t) => `• ${t}`).join('\n')}

Key Breakthroughs:
${digest.breakthroughs.map((b) => `• ${b}`).join('\n')}

Emotional Arc:
${digest.emotionalArcSummary}

Weekly Guidance:
${digest.weeklyAdvice}

Grounding Affirmation:
"${digest.affirmation}"`;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-2xl border border-stone-200 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-stone-200 flex items-center justify-between bg-stone-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display text-stone-900">
                Weekly AI Reflection Digest
              </h2>
              <p className="text-xs text-stone-500">
                Synthesizing {targetEntries.length} reflections from your private Firestore records
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {!digest ? (
            <div className="text-center py-8 px-4 space-y-4 max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center border border-amber-200">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold font-display text-stone-900">
                Synthesize Your Week's Themes & Breakthroughs
              </h3>
              {targetEntries.length === 0 ? (
                <div className="space-y-4">
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    You don't have any reflections recorded yet. Write your first journal entry to unlock personalized AI weekly digests!
                  </p>
                  {onOpenNewEntry && (
                    <button
                      id="digest-write-first-entry-btn"
                      onClick={() => {
                        onClose();
                        onOpenNewEntry();
                      }}
                      className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs sm:text-sm transition-all shadow-md"
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Write Your First Reflection</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Gemini Flash will read your latest {targetEntries.length} journal entries to formulate an executive emotional diagnosis, highlight cognitive breakthroughs, and craft personalized guidance for the days ahead.
                  </p>

                  {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl text-left">
                      {error}
                    </div>
                  )}

                  <button
                    id="generate-digest-btn"
                    onClick={handleGenerateDigest}
                    disabled={isGenerating}
                    className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm transition-all shadow-md disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                        <span>Gemini is synthesizing your week...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>Generate Weekly Digest</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top Banner with Emoji & Score */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50 via-stone-50 to-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <span className="text-4xl">{digest.overallMoodEmoji}</span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                      Weekly Holistic Tone
                    </p>
                    <p className="text-lg font-bold text-stone-900 font-display">
                      Average Sentiment: {digest.sentimentAverage}/10
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCopyText}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors shadow-2xs"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied to Clipboard</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Digest</span>
                    </>
                  )}
                </button>
              </div>

              {/* Affirmation Card */}
              {digest.affirmation && (
                <div className="p-4 rounded-xl bg-stone-900 text-amber-200 flex items-start space-x-3 text-xs sm:text-sm italic">
                  <Quote className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">"{digest.affirmation}"</p>
                </div>
              )}

              {/* Emotional Arc Summary */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Emotional Arc & Headspace Evolution
                </h4>
                <p className="text-xs sm:text-sm text-stone-800 bg-stone-50 p-4 rounded-xl border border-stone-200 leading-relaxed">
                  {digest.emotionalArcSummary}
                </p>
              </div>

              {/* Key Themes & Breakthroughs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200">
                  <div className="flex items-center space-x-1.5 text-amber-900 text-xs font-bold uppercase tracking-wider mb-2.5">
                    <Lightbulb className="w-4 h-4 text-amber-700" />
                    <span>Recurring Themes</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-stone-800">
                    {digest.themes.map((t, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200">
                  <div className="flex items-center space-x-1.5 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-2.5">
                    <Award className="w-4 h-4 text-emerald-700" />
                    <span>Breakthroughs & Wins</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-stone-800">
                    {digest.breakthroughs.map((b, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Weekly Advice */}
              <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
                <div className="flex items-center space-x-1.5 text-stone-900 text-xs font-bold uppercase tracking-wider mb-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <span>MindMirror's Compassionate Counsel for Next Week</span>
                </div>
                <p className="text-xs sm:text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">
                  {digest.weeklyAdvice}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <span className="text-[11px] text-stone-400">
            Persisted in Firestore subcollection `users/{'{uid}'}/digests`
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
