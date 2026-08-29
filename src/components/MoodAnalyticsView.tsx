import React from 'react';
import { JournalEntry } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  Sparkles,
  TrendingUp,
  Heart,
  Zap,
  Smile,
  Calendar,
  Compass,
  Activity,
} from 'lucide-react';

interface MoodAnalyticsViewProps {
  entries: JournalEntry[];
  onOpenNewEntry: () => void;
}

export const MoodAnalyticsView: React.FC<MoodAnalyticsViewProps> = ({
  entries,
  onOpenNewEntry,
}) => {
  // Sort entries chronologically (oldest to newest) for line chart
  const sortedEntries = [...entries].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Prepare chart data points
  const chartData = sortedEntries.map((e) => ({
    date: new Date(e.createdAt).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }),
    score: e.sentiment?.score ?? 7,
    label: e.sentiment?.label || 'Reflective',
    emoji: e.sentiment?.emoji || '😌',
    title: e.title,
  }));

  // Calculate stats
  const totalEntries = entries.length;
  const avgScore =
    totalEntries > 0
      ? (
          entries.reduce((acc, curr) => acc + (curr.sentiment?.score ?? 7), 0) /
          totalEntries
        ).toFixed(1)
      : '0.0';

  // Count dominant emotions
  const emotionCounts: Record<string, number> = {};
  entries.forEach((e) => {
    (e.sentiment?.dominantEmotions || []).forEach((emotion) => {
      const trimmed = emotion.trim();
      if (trimmed) {
        emotionCounts[trimmed] = (emotionCounts[trimmed] || 0) + 1;
      }
    });
  });

  const topEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Energy distribution
  const energyCounts = {
    Low: 0,
    Moderate: 0,
    High: 0,
  };
  entries.forEach((e) => {
    const level = e.sentiment?.energyLevel || 'Moderate';
    if (level in energyCounts) {
      energyCounts[level as keyof typeof energyCounts]++;
    }
  });

  // Highest score entry
  const peakEntry = [...entries].sort(
    (a, b) => (b.sentiment?.score ?? 0) - (a.sentiment?.score ?? 0)
  )[0];

  if (entries.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200/90 p-12 text-center">
        <Activity className="w-12 h-12 text-stone-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-stone-800">No Sentiment Data Yet</h3>
        <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
          Complete your first journal entry to start charting your emotional arc, sentiment scores, and psychological trends with Gemini.
        </p>
        <button
          onClick={onOpenNewEntry}
          className="mt-6 px-4 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800 transition-colors"
        >
          Create First Reflection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Average Sentiment</span>
            <Smile className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-stone-900 font-display">
              {avgScore}
            </span>
            <span className="text-xs text-stone-500 font-medium">/ 10 scale</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            Calculated across {totalEntries} reflections
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Total Entries</span>
            <Calendar className="w-4 h-4 text-sky-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-stone-900 font-display">
              {totalEntries}
            </span>
            <span className="text-xs text-stone-500 font-medium">sessions</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            Persisted securely in Firestore
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Peak Clarity Day</span>
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-amber-800 font-display truncate">
              {peakEntry?.sentiment?.emoji || '😌'} {peakEntry?.sentiment?.label || 'Calm'}
            </span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1 truncate">
            Score: {peakEntry?.sentiment?.score || 10}/10 • "{peakEntry?.title}"
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Energy Breakdown</span>
            <Zap className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-center space-x-3 text-xs font-medium">
            <span className="text-rose-600 font-bold">{energyCounts.High} High</span>
            <span>•</span>
            <span className="text-amber-600 font-bold">{energyCounts.Moderate} Mod</span>
            <span>•</span>
            <span className="text-sky-600 font-bold">{energyCounts.Low} Low</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            Extracted cognitive vitality
          </p>
        </div>
      </div>

      {/* Main Sentiment Arc Area Chart */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-800 mb-1">
              <TrendingUp className="w-4 h-4 text-amber-600" />
              <span>Timeline Visualization</span>
            </div>
            <h2 className="text-xl font-bold font-display text-stone-900">
              Emotional Sentiment Arc
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Tracks your sentiment trajectory evaluated by Gemini Flash from 1 (distress) to 10 (peak peace & flow).
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="sentimentGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D97706" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#D97706" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
              <XAxis
                dataKey="date"
                stroke="#A8A29E"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#E7E5E4' }}
              />
              <YAxis
                domain={[1, 10]}
                stroke="#A8A29E"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#E7E5E4' }}
                ticks={[2, 4, 6, 8, 10]}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-stone-900 text-white p-3 rounded-xl text-xs shadow-lg space-y-1">
                        <p className="font-bold flex items-center space-x-1">
                          <span>{data.emoji}</span>
                          <span>{data.title}</span>
                        </p>
                        <p className="text-amber-400 font-semibold">
                          Score: {data.score}/10 ({data.label})
                        </p>
                        <p className="text-stone-400 text-[10px]">{data.date}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#D97706"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#sentimentGradient)"
                activeDot={{ r: 6, fill: '#B45309', stroke: '#FFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dominant Emotions Cloud */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-2xs">
        <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
          <Heart className="w-4 h-4 text-rose-500" />
          <span>Dominant Emotional Themes</span>
        </div>
        <h3 className="text-lg font-bold font-display text-stone-900 mb-4">
          Recurring Internal Landscapes
        </h3>

        {topEmotions.length === 0 ? (
          <p className="text-xs text-stone-400">No emotional keywords extracted yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {topEmotions.map(([emotion, count], idx) => {
              const bgStyles = [
                'bg-amber-100/90 text-amber-900 border-amber-200',
                'bg-sky-100/90 text-sky-900 border-sky-200',
                'bg-emerald-100/90 text-emerald-900 border-emerald-200',
                'bg-rose-100/90 text-rose-900 border-rose-200',
                'bg-stone-100 text-stone-800 border-stone-200',
              ];
              return (
                <div
                  key={emotion}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center space-x-1.5 shadow-2xs ${
                    bgStyles[idx % bgStyles.length]
                  }`}
                >
                  <span>{emotion}</span>
                  <span className="w-4 h-4 rounded-full bg-white/70 text-stone-800 text-[10px] flex items-center justify-center font-bold">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
