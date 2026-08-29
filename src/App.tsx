import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { AuthLanding } from './components/AuthLanding';
import { JournalEditor } from './components/JournalEditor';
import { EntryCard } from './components/EntryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { ActionItemsView } from './components/ActionItemsView';
import { MoodAnalyticsView } from './components/MoodAnalyticsView';
import { WeeklyDigestModal } from './components/WeeklyDigestModal';
import { ThreatModelModal } from './components/ThreatModelModal';
import { db } from './lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { JournalEntry } from './types';
import {
  Plus,
  Search,
  BookOpen,
  Filter,
  Sparkles,
  Smile,
  Calendar,
  Layers,
  HeartHandshake,
  Loader2,
  Mic,
} from 'lucide-react';

function DashboardContent() {
  const { user, userProfile, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'journal' | 'actions' | 'analytics'>('journal');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState(true);

  const [isCreatingEntry, setIsCreatingEntry] = useState(false);
  const [selectedEntryForDetail, setSelectedEntryForDetail] = useState<JournalEntry | null>(null);
  const [showWeeklyDigest, setShowWeeklyDigest] = useState(false);
  const [showThreatModel, setShowThreatModel] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string>('all');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');

  // Real-time Firestore subscription to user's isolated entries
  useEffect(() => {
    if (!user) return;

    const entriesColRef = collection(db, 'users', user.uid, 'entries');
    const q = query(entriesColRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: JournalEntry[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as JournalEntry);
        });
        setEntries(list);
        setEntriesLoading(false);
      },
      (err) => {
        console.error('Firestore entries listener error:', err);
        setEntriesLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-amber-700 mx-auto" />
          <p className="text-sm font-medium text-stone-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthLanding onOpenThreatModel={() => setShowThreatModel(true)} />
        {showThreatModel && (
          <ThreatModelModal onClose={() => setShowThreatModel(false)} />
        )}
      </>
    );
  }

  // Extract unique moods and tags for filters
  const uniqueMoods = Array.from(
    new Set(entries.map((e) => e.sentiment?.emoji).filter(Boolean))
  );
  const uniqueTags = Array.from(
    new Set(entries.flatMap((e) => e.tags || []).filter(Boolean))
  );

  // Filter entries
  const filteredEntries = entries.filter((entry) => {
    const matchesSearch =
      !searchQuery ||
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.aiReflection && entry.aiReflection.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesMood =
      selectedMoodFilter === 'all' || entry.sentiment?.emoji === selectedMoodFilter;

    const matchesTag =
      selectedTagFilter === 'all' || (entry.tags && entry.tags.includes(selectedTagFilter));

    return matchesSearch && matchesMood && matchesTag;
  });

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col selection:bg-amber-100 selection:text-amber-900">
      {/* Sticky Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewEntry={() => {
          setActiveTab('journal');
          setIsCreatingEntry(true);
        }}
        onOpenWeeklyDigest={() => setShowWeeklyDigest(true)}
        onOpenThreatModel={() => setShowThreatModel(true)}
        entryCount={entries.length}
      />

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Render Tab Contents */}
        {activeTab === 'journal' && (
          <div className="space-y-6">
            {/* If actively composing, display the Journal Editor directly */}
            {isCreatingEntry ? (
              <JournalEditor
                onEntrySaved={(newEntry) => {
                  setIsCreatingEntry(false);
                  setSelectedEntryForDetail(newEntry);
                }}
                onCancel={() => setIsCreatingEntry(false)}
              />
            ) : (
              <>
                {/* Journal Welcome & Quick Action Banner */}
                <div className="bg-gradient-to-r from-amber-900 via-stone-900 to-amber-950 text-stone-100 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
                  <div className="relative z-10 max-w-2xl">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-3 border border-amber-500/30">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Welcome back, {userProfile?.displayName?.split(' ')[0] || 'Friend'}</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
                      Capture your thoughts & unburden your mind.
                    </h1>
                    <p className="mt-2 text-stone-300 text-xs sm:text-sm leading-relaxed">
                      Write freely or dictate your voice. MindMirror reflects with empathy, quantifies your emotional sentiment (1-10), and extracts actionable goals automatically.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        id="hero-new-entry-btn"
                        onClick={() => setIsCreatingEntry(true)}
                        className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs sm:text-sm transition-all shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Write or Dictate Reflection</span>
                      </button>

                      <button
                        id="hero-weekly-digest-btn"
                        onClick={() => setShowWeeklyDigest(true)}
                        className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm border border-white/20 transition-all backdrop-blur-xs"
                      >
                        <Calendar className="w-4 h-4 text-amber-300" />
                        <span>Weekly AI Digest</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
                  <div className="relative w-full md:w-80">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="search-entries-input"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search reflections, insights, themes..."
                      className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-start md:justify-end">
                    {/* Mood Filter */}
                    {uniqueMoods.length > 0 && (
                      <div className="flex items-center space-x-1">
                        <span className="text-[11px] font-semibold uppercase text-stone-400">Mood:</span>
                        <select
                          id="filter-mood-select"
                          value={selectedMoodFilter}
                          onChange={(e) => setSelectedMoodFilter(e.target.value)}
                          className="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="all">All Moods</option>
                          {uniqueMoods.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Tag Filter */}
                    {uniqueTags.length > 0 && (
                      <div className="flex items-center space-x-1">
                        <span className="text-[11px] font-semibold uppercase text-stone-400">Tag:</span>
                        <select
                          id="filter-tag-select"
                          value={selectedTagFilter}
                          onChange={(e) => setSelectedTagFilter(e.target.value)}
                          className="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="all">All Tags</option>
                          {uniqueTags.map((t) => (
                            <option key={t} value={t}>
                              #{t}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Journal Entries Feed */}
                {entriesLoading ? (
                  <div className="py-16 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-amber-700 mx-auto mb-2" />
                    <p className="text-xs text-stone-500">Loading your private reflections...</p>
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center max-w-lg mx-auto shadow-2xs">
                    <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4 border border-amber-200">
                      <BookOpen className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold font-display text-stone-900">
                      {searchQuery || selectedMoodFilter !== 'all' || selectedTagFilter !== 'all'
                        ? 'No Reflections Match Your Filter'
                        : 'Your Journal is Empty'}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
                      {searchQuery || selectedMoodFilter !== 'all' || selectedTagFilter !== 'all'
                        ? 'Try clearing the search query or changing the filter selections.'
                        : 'Begin your journey of self-reflection. Write a quick thought or speak your mind to receive personalized reflections and emotional analysis.'}
                    </p>
                    <button
                      id="empty-state-new-entry-btn"
                      onClick={() => setIsCreatingEntry(true)}
                      className="mt-6 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white hover:bg-stone-800 text-xs sm:text-sm font-semibold transition-all shadow-sm"
                    >
                      <Plus className="w-4 h-4 text-amber-400" />
                      <span>Create First Entry</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredEntries.map((entry) => (
                      <EntryCard
                        key={entry.id}
                        entry={entry}
                        onOpenDetail={(e) => setSelectedEntryForDetail(e)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'actions' && <ActionItemsView />}

        {activeTab === 'analytics' && (
          <MoodAnalyticsView
            entries={entries}
            onOpenNewEntry={() => {
              setActiveTab('journal');
              setIsCreatingEntry(true);
            }}
          />
        )}
      </main>

      {/* Modals & Dialogs */}
      {selectedEntryForDetail && (
        <EntryDetailModal
          entry={selectedEntryForDetail}
          onClose={() => setSelectedEntryForDetail(null)}
          onEntryDeleted={(id) => {
            setEntries((prev) => prev.filter((e) => e.id !== id));
            setSelectedEntryForDetail(null);
          }}
        />
      )}

      {showWeeklyDigest && (
        <WeeklyDigestModal
          entries={entries}
          onClose={() => setShowWeeklyDigest(false)}
          onOpenNewEntry={() => {
            setActiveTab('journal');
            setIsCreatingEntry(true);
          }}
        />
      )}

      {showThreatModel && (
        <ThreatModelModal onClose={() => setShowThreatModel(false)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DashboardContent />
    </AuthProvider>
  );
}
