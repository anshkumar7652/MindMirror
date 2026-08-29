import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSpeechRecognition } from '../lib/speech';
import { sanitizePayload } from '../lib/sanitize';
import { db } from '../lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { GuidedPrompt, JournalEntry, ActionItem } from '../types';
import {
  Mic,
  MicOff,
  Sparkles,
  RefreshCw,
  Lightbulb,
  X,
  Tag,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Volume2,
  Radio,
  CornerDownLeft,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface JournalEditorProps {
  onEntrySaved: (entry: JournalEntry) => void;
  onCancel: () => void;
}

const DEFAULT_PROMPTS: GuidedPrompt[] = [
  {
    id: 'gratitude-1',
    category: 'Gratitude',
    title: 'Hidden Light',
    prompt: 'What was a moment of subtle joy or deep gratitude you experienced today?',
  },
  {
    id: 'clarity-1',
    category: 'Clarity',
    title: 'Mind Space',
    prompt: 'What thought has been occupying the most emotional bandwidth for you recently?',
  },
  {
    id: 'growth-1',
    category: 'Growth',
    title: 'The Challenge',
    prompt: 'What friction did you encounter today, and how did it test your boundaries or patience?',
  },
  {
    id: 'vision-1',
    category: 'Vision',
    title: 'Next Step',
    prompt: 'What is one concrete shift in habits or mindset that would make tomorrow more fulfilling?',
  },
  {
    id: 'unfiltered-1',
    category: 'Free Flow',
    title: 'Stream of Consciousness',
    prompt: 'Write continuously without judgment about whatever is surfacing in your mind right now.',
  },
];

const PRESET_TAGS = ['Mindfulness', 'Career', 'Health', 'Relationships', 'Gratitude', 'Creativity', 'Anxiety', 'Growth'];

export const JournalEditor: React.FC<JournalEditorProps> = ({ onEntrySaved, onCancel }) => {
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedPrompt, setSelectedPrompt] = useState<GuidedPrompt | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [showPrompts, setShowPrompts] = useState(true);

  const [isReflecting, setIsReflecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastReflectedData, setLastReflectedData] = useState<any | null>(null);

  // Web Speech API hook with live audio analysis
  const {
    isListening,
    transcript,
    interimTranscript,
    audioLevel,
    isSupported: isSpeechSupported,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    onFinalTranscript: (text) => {
      setContent((prev) => (prev ? `${prev.trim()} ${text}` : text));
    },
  });

  const insertInterimNow = () => {
    if (interimTranscript.trim()) {
      setContent((prev) => (prev ? `${prev.trim()} ${interimTranscript.trim()}` : interimTranscript.trim()));
      resetTranscript();
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customTagInput.trim()) {
      e.preventDefault();
      const cleanTag = customTagInput.trim().replace(/^#/, '');
      if (!selectedTags.includes(cleanTag)) {
        setSelectedTags([...selectedTags, cleanTag]);
      }
      setCustomTagInput('');
    }
  };

  const selectPrompt = (prompt: GuidedPrompt) => {
    setSelectedPrompt(prompt);
    if (!title) {
      setTitle(prompt.title);
    }
  };

  const handleSaveAndReflect = async () => {
    if (!user) {
      setErrorMessage('You must be signed in to save entries.');
      return;
    }

    if (!content.trim()) {
      setErrorMessage('Please enter your reflections or speak your thoughts before submitting.');
      return;
    }

    setIsReflecting(true);
    setErrorMessage(null);

    try {
      // Step 1: Call Express Backend to generate Gemini Reflection & Sentiment
      const response = await fetch('/api/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || 'Untitled Journal Entry',
          content: content.trim(),
          promptUsed: selectedPrompt ? `${selectedPrompt.title}: ${selectedPrompt.prompt}` : undefined,
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const { data } = await response.json();
      setLastReflectedData(data);

      const entryId = `entry_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const nowIso = new Date().toISOString();

      const newEntry: JournalEntry = {
        id: entryId,
        userId: user.uid,
        title: title.trim() || `${data.sentiment?.label || 'Reflective'} Entry`,
        content: content.trim(),
        promptUsed: selectedPrompt?.prompt,
        tags: selectedTags,
        sentiment: data.sentiment || {
          score: 7,
          emoji: '😌',
          label: 'Calm & Grounded',
          summary: 'Thoughtful reflection recorded.',
          energyLevel: 'Moderate',
          dominantEmotions: ['Clarity', 'Peace'],
        },
        aiReflection: data.reflection || 'Your thoughts have been safely recorded and reflected.',
        actionItems: Array.isArray(data.actionItems) ? data.actionItems : [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Step 2: Persist Entry to Cloud Firestore (Isolated user subcollection)
      const entryDocRef = doc(db, 'users', user.uid, 'entries', entryId);
      await setDoc(
        entryDocRef,
        sanitizePayload({
          ...newEntry,
          serverTimestamp: serverTimestamp(),
        })
      );

      // Step 3: Persist Extracted Action Items to Firestore subcollection `users/{userId}/actionItems`
      if (Array.isArray(data.actionItems) && data.actionItems.length > 0) {
        for (const itemText of data.actionItems) {
          const actionId = `action_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
          const actionDocRef = doc(db, 'users', user.uid, 'actionItems', actionId);
          const actionPayload: ActionItem = {
            id: actionId,
            userId: user.uid,
            entryId: entryId,
            text: itemText,
            status: 'pending',
            category: 'growth',
            createdAt: nowIso,
            completedAt: null,
          };
          await setDoc(actionDocRef, sanitizePayload(actionPayload));
        }
      }

      // Celebrate successful save & reflection
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#D97706', '#F59E0B', '#10B981'],
        });
      } catch {
        // ignore
      }

      onEntrySaved(newEntry);
    } catch (err: any) {
      console.error('Failed to reflect and save entry:', err);
      setErrorMessage(
        `Failed to complete reflection: ${err.message || 'Network error'}. Your text is preserved. Click 'Retry Reflection & Save' below.`
      );
    } finally {
      setIsReflecting(false);
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-6 sm:p-8 relative">
      {/* Header with Cancel/Close */}
      <div className="flex items-center justify-between pb-5 border-b border-stone-200/80">
        <div>
          <h2 className="text-2xl font-bold font-display text-stone-900">
            Compose Private Reflection
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Express yourself freely. MindMirror provides empathetic feedback, tone insights, and extracts goals.
          </p>
        </div>
        <button
          id="editor-close-btn"
          onClick={onCancel}
          className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors"
          title="Cancel"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Guided Prompts Drawer / Toggle */}
      {showPrompts && (
        <div className="mt-5 p-4 bg-amber-50/70 border border-amber-200/70 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-900">
              <Lightbulb className="w-4 h-4 text-amber-700" />
              <span>Inspiration & Guided Prompts</span>
            </div>
            <button
              onClick={() => setShowPrompts(false)}
              className="text-xs text-amber-800 hover:text-amber-950 underline"
            >
              Hide Prompts
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {DEFAULT_PROMPTS.map((p) => {
              const isSelected = selectedPrompt?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPrompt(p)}
                  className={`text-left p-3 rounded-lg border transition-all text-xs ${
                    isSelected
                      ? 'bg-amber-100/90 border-amber-400 text-amber-950 font-medium shadow-2xs'
                      : 'bg-white/90 border-amber-200/60 text-stone-700 hover:bg-amber-100/40'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold text-stone-900 mb-1">
                    <span>{p.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-200/60 text-amber-900">
                      {p.category}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-stone-600 leading-relaxed">{p.prompt}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Title Input */}
      <div className="mt-6">
        <label htmlFor="journal-title-input" className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
          Entry Title
        </label>
        <input
          id="journal-title-input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={selectedPrompt ? selectedPrompt.title : 'E.g., Morning Thoughts, Breakthrough at Work, Finding Stillness...'}
          className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition-all font-medium text-base sm:text-lg"
        />
      </div>

      {/* Main Journal Content Area with Mic Button */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="journal-content-textarea" className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Your Reflection {selectedPrompt && <span className="text-amber-700 font-normal lowercase">({selectedPrompt.title})</span>}
          </label>

          {/* Voice to Text Trigger */}
          <div className="flex items-center space-x-2">
            {isSpeechSupported ? (
              <button
                id="voice-dictation-btn"
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isListening
                    ? 'bg-rose-500 text-white animate-pulse shadow-sm shadow-rose-500/30'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-300/80'
                }`}
                title={isListening ? 'Stop recording speech' : 'Start voice dictation'}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-3.5 h-3.5 text-white" />
                    <span>Listening... (Click to Stop)</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-amber-700" />
                    <span>Dictate with Voice</span>
                  </>
                )}
              </button>
            ) : (
              <span className="text-[11px] text-stone-400">Speech dictation not supported in this browser</span>
            )}
          </div>
        </div>

        {/* Live Audio Level & Dictation Feedback Bar */}
        {isListening && (
          <div className="mb-3 p-3 bg-rose-50/90 border border-rose-200 rounded-xl text-xs text-rose-950 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2 min-w-0 flex-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
                <span className="font-semibold text-rose-900 shrink-0">Live Dictation:</span>
                <span className="italic text-rose-800 truncate">
                  {interimTranscript || 'Listening for your voice... speak now'}
                </span>
              </div>

              {/* Real-time Audio Level Meter Bars */}
              <div className="flex items-center space-x-1 shrink-0 px-2 py-1 bg-white/80 rounded-md border border-rose-200">
                <Volume2 className="w-3.5 h-3.5 text-rose-600" />
                <div className="flex items-end space-x-0.5 h-3.5 w-12">
                  <div
                    className="w-1.5 bg-rose-500 rounded-full transition-all duration-75"
                    style={{ height: `${Math.max(15, Math.min(100, audioLevel * 1.2))}%` }}
                  />
                  <div
                    className="w-1.5 bg-rose-500 rounded-full transition-all duration-75"
                    style={{ height: `${Math.max(25, Math.min(100, audioLevel * 1.5))}%` }}
                  />
                  <div
                    className="w-1.5 bg-rose-500 rounded-full transition-all duration-75"
                    style={{ height: `${Math.max(15, Math.min(100, audioLevel * 0.9))}%` }}
                  />
                  <div
                    className="w-1.5 bg-rose-500 rounded-full transition-all duration-75"
                    style={{ height: `${Math.max(30, Math.min(100, audioLevel * 1.8))}%` }}
                  />
                </div>
              </div>

              {interimTranscript && (
                <button
                  type="button"
                  onClick={insertInterimNow}
                  className="flex items-center space-x-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-[11px] font-medium transition-colors shrink-0"
                  title="Insert pending text immediately"
                >
                  <CornerDownLeft className="w-3 h-3" />
                  <span>Insert Text</span>
                </button>
              )}
            </div>
          </div>
        )}

        {speechError && (
          <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Microphone Notice</p>
              <p className="text-amber-800 mt-0.5 leading-relaxed">{speechError}</p>
              <p className="text-[11px] text-stone-500 mt-1">
                Tip: If your browser blocks microphone access inside the embedded preview frame, try opening the application in a new browser tab or grant microphone permission in site settings.
              </p>
            </div>
          </div>
        )}

        <div className="relative">
          <textarea
            id="journal-content-textarea"
            rows={10}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What is truly on your mind today? Write about your feelings, obstacles, accomplishments, or moments of wonder..."
            className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition-all font-normal text-base leading-relaxed resize-y"
          />

          <div className="absolute bottom-3 right-3 text-[11px] text-stone-400 bg-white/80 px-2 py-0.5 rounded-md backdrop-blur-xs border border-stone-200/50">
            {wordCount} words • {charCount} chars
          </div>
        </div>
      </div>

      {/* Tags Selector */}
      <div className="mt-5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
          Themes & Focus Tags
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200/80 border border-stone-200'
                }`}
              >
                #{tag}
              </button>
            );
          })}

          <div className="inline-flex items-center">
            <input
              id="custom-tag-input"
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={handleAddCustomTag}
              placeholder="+ custom tag (Enter)"
              className="px-3 py-1 text-xs bg-stone-50 border border-stone-200 rounded-full text-stone-700 placeholder:text-stone-400 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Error Banner with Retry */}
      {errorMessage && (
        <div className="mt-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-3 text-rose-800 text-sm">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">Reflection / Save Issue</p>
            <p className="text-xs text-rose-700 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="mt-8 pt-5 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-stone-500 flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>Gemini will provide tone analysis, mood scoring (1-10), and extract action items.</span>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            id="editor-discard-btn"
            type="button"
            onClick={onCancel}
            disabled={isReflecting}
            className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-100 text-sm font-medium transition-colors"
          >
            Discard
          </button>

          <button
            id="reflect-save-btn"
            type="button"
            onClick={handleSaveAndReflect}
            disabled={isReflecting || !content.trim()}
            className="w-1/2 sm:w-auto flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm transition-all shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isReflecting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                <span>Reflecting with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Reflect & Save Entry</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
