export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
  lastLoginAt: string;
}

export interface SentimentData {
  score: number; // 1 to 10 scale (1 = very low / distressed, 10 = euphoric / peak peace)
  emoji: string; // e.g. 😌, 💡, 🌿, 🎯, ⛈️, 🔥
  label: string; // e.g. "Calm & Grounded", "Energized & Motivated", "Overwhelmed", etc.
  summary: string; // 1-2 sentence emotional diagnosis
  energyLevel: 'Low' | 'Moderate' | 'High';
  dominantEmotions: string[];
}

export interface ActionItem {
  id: string;
  userId: string;
  entryId: string;
  text: string;
  status: 'pending' | 'completed';
  category: 'personal' | 'growth' | 'wellness' | 'career' | 'relationship';
  createdAt: string;
  completedAt?: string | null;
}

export interface ReflectionMessage {
  id: string;
  userId: string;
  entryId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  promptUsed?: string;
  tags: string[];
  sentiment: SentimentData;
  aiReflection: string;
  actionItems: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyDigest {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  entryCount: number;
  overallMoodEmoji: string;
  sentimentAverage: number;
  themes: string[];
  breakthroughs: string[];
  emotionalArcSummary: string;
  weeklyAdvice: string;
  affirmation: string;
  createdAt: string;
}

export interface GuidedPrompt {
  id: string;
  category: string;
  title: string;
  prompt: string;
}
