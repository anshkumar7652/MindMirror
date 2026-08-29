import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  BookOpen,
  CheckSquare,
  BarChart3,
  Calendar,
  ShieldCheck,
  LogOut,
  Plus,
  User,
  Shield,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'journal' | 'actions' | 'analytics';
  setActiveTab: (tab: 'journal' | 'actions' | 'analytics') => void;
  onOpenNewEntry: () => void;
  onOpenWeeklyDigest: () => void;
  onOpenThreatModel: () => void;
  entryCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewEntry,
  onOpenWeeklyDigest,
  onOpenThreatModel,
  entryCount,
}) => {
  const { user, userProfile, signOut } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-stone-50/90 backdrop-blur-md border-b border-stone-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-700 text-white flex items-center justify-center shadow-sm shadow-amber-900/10">
              <Sparkles className="w-5 h-5 text-amber-100" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold font-display tracking-tight text-stone-900">
                  MindMirror
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100/70 text-amber-800 border border-amber-200/60">
                  Gemini AI
                </span>
              </div>
              <p className="text-xs text-stone-500 hidden md:block">
                Intelligent Reflection & Emotional Sentiment
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="flex items-center space-x-1 sm:space-x-2 bg-stone-200/60 p-1 rounded-xl border border-stone-300/40">
            <button
              id="tab-journal-btn"
              onClick={() => setActiveTab('journal')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'journal'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/40'
              }`}
            >
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>Entries</span>
              {entryCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-stone-100 text-stone-600 border border-stone-200">
                  {entryCount}
                </span>
              )}
            </button>

            <button
              id="tab-actions-btn"
              onClick={() => setActiveTab('actions')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'actions'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/40'
              }`}
            >
              <CheckSquare className="w-4 h-4 text-emerald-600" />
              <span>Action Goals</span>
            </button>

            <button
              id="tab-analytics-btn"
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'analytics'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/40'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-sky-600" />
              <span>Mood Insights</span>
            </button>
          </nav>

          {/* Right Actions & User Profile */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Weekly Digest Action */}
            <button
              id="weekly-digest-header-btn"
              onClick={onOpenWeeklyDigest}
              title="Generate Weekly AI Digest"
              className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors shadow-2xs"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden lg:inline">Weekly Digest</span>
            </button>

            {/* Security / Threat Model Action */}
            <button
              id="threat-model-header-btn"
              onClick={onOpenThreatModel}
              title="Security & Architecture Threat Model"
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200/70 border border-stone-200 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden xl:inline">Security</span>
            </button>

            {/* New Entry Primary CTA */}
            <button
              id="header-new-entry-btn"
              onClick={onOpenNewEntry}
              className="flex items-center space-x-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-stone-900 text-stone-50 hover:bg-stone-800 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>New Entry</span>
            </button>

            {/* Interactive User Account Dropdown Menu */}
            <div className="relative pl-1 sm:pl-2 border-l border-stone-200" ref={menuRef}>
              <button
                id="account-profile-btn"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                className="flex items-center space-x-1.5 p-1 rounded-full hover:ring-2 hover:ring-amber-400/50 transition-all focus:outline-none"
                title="View Account Profile"
              >
                {userProfile?.photoURL ? (
                  <img
                    src={userProfile.photoURL}
                    alt={userProfile.displayName || 'User'}
                    className="w-8 h-8 rounded-full ring-2 ring-stone-200 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-xs">
                    {(userProfile?.displayName || 'U')[0].toUpperCase()}
                  </div>
                )}
                <ChevronDown className="w-3 h-3 text-stone-500 hidden sm:block" />
              </button>

              {/* Profile Dropdown Popover */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-stone-200 shadow-xl py-2 z-50 animate-in fade-in-50 zoom-in-95">
                  <div className="px-4 py-3 border-b border-stone-100">
                    <div className="flex items-center space-x-3">
                      {userProfile?.photoURL ? (
                        <img
                          src={userProfile.photoURL}
                          alt={userProfile.displayName || 'User'}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-stone-200"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm">
                          {(userProfile?.displayName || 'U')[0].toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {userProfile?.displayName || 'MindMirror User'}
                        </p>
                        <p className="text-xs text-stone-500 truncate">
                          {userProfile?.email || user?.email || 'Authenticated'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-2 text-xs space-y-1.5 text-stone-600 bg-stone-50/50">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">Security Rule:</span>
                      <span className="font-medium text-emerald-700 flex items-center">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Isolated UID
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">Total Entries:</span>
                      <span className="font-semibold text-stone-900">{entryCount}</span>
                    </div>
                  </div>

                  <div className="p-2 border-t border-stone-100 space-y-1">
                    <button
                      id="profile-threat-model-btn"
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenThreatModel();
                      }}
                      className="w-full text-left flex items-center space-x-2 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Security & Threat Model</span>
                    </button>

                    <button
                      id="sign-out-btn"
                      onClick={() => {
                        setShowProfileMenu(false);
                        signOut();
                      }}
                      className="w-full text-left flex items-center space-x-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
