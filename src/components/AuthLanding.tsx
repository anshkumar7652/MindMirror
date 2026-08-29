import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Mic, Brain, CheckCircle2, Shield, Lock, Compass, BarChart3, ArrowRight } from 'lucide-react';

interface AuthLandingProps {
  onOpenThreatModel: () => void;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({ onOpenThreatModel }) => {
  const { signIn, loading, authError } = useAuth();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col justify-between selection:bg-amber-100 selection:text-amber-900">
      {/* Top Bar */}
      <nav className="max-w-6xl mx-auto w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-700 text-white flex items-center justify-center shadow-md shadow-amber-900/10">
            <Sparkles className="w-5 h-5 text-amber-100" />
          </div>
          <span className="text-xl font-bold font-display tracking-tight text-stone-900">
            MindMirror
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            id="landing-threat-model-btn"
            onClick={onOpenThreatModel}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 bg-white hover:bg-stone-100 transition-colors flex items-center space-x-1.5 shadow-2xs"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>Threat Model & Rules</span>
          </button>
        </div>
      </nav>

      {/* Main Hero & Authentication Area */}
      <main className="max-w-5xl mx-auto px-6 py-12 md:py-16 text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-amber-100/80 text-amber-900 text-xs font-semibold uppercase tracking-wider mb-6 border border-amber-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          <span>Intelligent Journaling & Cognitive Reflection</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold font-display text-stone-900 tracking-tight max-w-3xl mx-auto leading-[1.15]">
          A sacred space for your thoughts, reflected by <span className="text-amber-700 italic">Gemini AI</span>.
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-stone-600 max-w-2xl mx-auto font-normal leading-relaxed">
          Write or dictate your daily experiences. MindMirror provides empathetic cognitive reflections, tracks your emotional sentiment arc, and distills actionable goals into isolated private records.
        </p>

        {/* Authentication Card */}
        <div className="mt-10 max-w-md mx-auto bg-white p-8 rounded-2xl border border-stone-200/90 shadow-lg shadow-stone-200/50">
          {authError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 text-left">
              {authError}
            </div>
          )}

          <button
            id="google-sign-in-btn"
            onClick={() => signIn()}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-3 py-3.5 px-6 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-base transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed group"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{loading ? 'Authenticating...' : 'Sign in with Google'}</span>
            <ArrowRight className="w-4 h-4 ml-1 text-stone-400 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-stone-500">
            <Lock className="w-3.5 h-3.5 text-stone-400" />
            <span>Strict User Data Isolation via Cloud Firestore Rules</span>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 border border-amber-100">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-900 text-base">Multimodal Dictation</h3>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Express your feelings via natural voice-to-text dictation with live interim speech recognition or typing with guided prompts.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center mb-4 border border-sky-100">
              <Brain className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-900 text-base">Gemini Reflection & Tone</h3>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Receive deep empathetic feedback and precise sentiment scoring (1-10 scale & mood emojis) to map your emotional trajectory.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 border border-emerald-100">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-stone-900 text-base">Action Item Extraction</h3>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Implicit micro-goals and tasks are automatically extracted and organized into your private interactive Action collection.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto w-full px-6 py-6 border-t border-stone-200 text-xs text-stone-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <span>Protected by Firebase Auth & Cloud Firestore Security Rules</span>
        </div>
        <div className="flex items-center space-x-4">
          <button onClick={onOpenThreatModel} className="hover:text-stone-800 underline">
            Architecture Threat Model
          </button>
          <span>•</span>
          <span>Powered by Google Gemini AI</span>
        </div>
      </footer>
    </div>
  );
};
