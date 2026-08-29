import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { ActionItem } from '../types';
import { sanitizePayload } from '../lib/sanitize';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Filter,
  CheckCircle2,
  Calendar,
  Sparkles,
  Tag,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ActionItemsView: React.FC = () => {
  const { user } = useAuth();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [newActionText, setNewActionText] = useState('');
  const [newCategory, setNewCategory] = useState<ActionItem['category']>('growth');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (!user) return;

    const actionColRef = collection(db, 'users', user.uid, 'actionItems');
    const q = query(actionColRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: ActionItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as ActionItem);
        });
        setActionItems(items);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching action items:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const toggleComplete = async (item: ActionItem) => {
    if (!user) return;
    const isNowCompleted = item.status !== 'completed';
    const updatedStatus = isNowCompleted ? 'completed' : 'pending';
    const completedAt = isNowCompleted ? new Date().toISOString() : null;

    try {
      const docRef = doc(db, 'users', user.uid, 'actionItems', item.id);
      await updateDoc(
        docRef,
        sanitizePayload({
          status: updatedStatus,
          completedAt: completedAt,
        })
      );

      if (isNowCompleted) {
        try {
          confetti({
            particleCount: 30,
            spread: 50,
            origin: { y: 0.7 },
          });
        } catch {
          // ignore
        }
      }
    } catch (err) {
      console.error('Failed to update action item:', err);
    }
  };

  const deleteItem = async (itemId: string) => {
    if (!user) return;
    try {
      const docRef = doc(db, 'users', user.uid, 'actionItems', itemId);
      await deleteDoc(docRef);
    } catch (err) {
      console.error('Failed to delete action item:', err);
    }
  };

  const handleCreateCustomAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newActionText.trim()) return;

    setIsAdding(true);
    const actionId = `action_${Date.now()}_custom`;
    const newAction: ActionItem = {
      id: actionId,
      userId: user.uid,
      entryId: 'manual',
      text: newActionText.trim(),
      status: 'pending',
      category: newCategory,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    try {
      const docRef = doc(db, 'users', user.uid, 'actionItems', actionId);
      await setDoc(docRef, sanitizePayload(newAction));
      setNewActionText('');
    } catch (err) {
      console.error('Failed to create custom action item:', err);
    } finally {
      setIsAdding(false);
    }
  };

  const filteredItems = actionItems.filter((item) => {
    const matchesStatus =
      filterStatus === 'all'
        ? true
        : filterStatus === 'completed'
        ? item.status === 'completed'
        : item.status !== 'completed';

    const matchesCategory =
      filterCategory === 'all' ? true : item.category === filterCategory;

    return matchesStatus && matchesCategory;
  });

  const completedCount = actionItems.filter((i) => i.status === 'completed').length;
  const pendingCount = actionItems.filter((i) => i.status !== 'completed').length;

  return (
    <div className="space-y-6">
      {/* Overview Top Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-1">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>AI-Extracted & Self-Authored Goals</span>
            </div>
            <h2 className="text-2xl font-bold font-display text-stone-900">
              Action Items & Intentions
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              MindMirror automatically distills actionable micro-goals from your journal reflections into this isolated tracker.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-stone-50 p-2.5 rounded-xl border border-stone-200 shrink-0">
            <div className="text-center px-3">
              <p className="text-xs text-stone-500 font-medium">Pending</p>
              <p className="text-lg font-bold text-amber-700">{pendingCount}</p>
            </div>
            <div className="h-8 w-px bg-stone-200" />
            <div className="text-center px-3">
              <p className="text-xs text-stone-500 font-medium">Completed</p>
              <p className="text-lg font-bold text-emerald-700">{completedCount}</p>
            </div>
          </div>
        </div>

        {/* Add New Goal Form */}
        <form onSubmit={handleCreateCustomAction} className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <input
            id="new-action-text-input"
            type="text"
            value={newActionText}
            onChange={(e) => setNewActionText(e.target.value)}
            placeholder="Add an actionable goal or intention..."
            className="flex-1 px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500/20 font-medium"
          />

          <select
            id="new-action-category-select"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as any)}
            className="px-3 py-2.5 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-700 font-medium focus:outline-none focus:border-emerald-600"
          >
            <option value="growth">Growth</option>
            <option value="personal">Personal</option>
            <option value="wellness">Wellness</option>
            <option value="career">Career</option>
            <option value="relationship">Relationship</option>
          </select>

          <button
            id="add-action-item-btn"
            type="submit"
            disabled={isAdding || !newActionText.trim()}
            className="flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold disabled:opacity-40 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Add Goal</span>
          </button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-stone-200/90 shadow-2xs">
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'all'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            All ({actionItems.length})
          </button>
          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'pending'
                ? 'bg-amber-700 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            onClick={() => setFilterStatus('completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === 'completed'
                ? 'bg-emerald-700 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Completed ({completedCount})
          </button>
        </div>

        {/* Category Pill Filter */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Category:
          </span>
          {['all', 'growth', 'personal', 'wellness', 'career', 'relationship'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize transition-all ${
                filterCategory === cat
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Action Items List */}
      {loading ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-stone-200">
          <p className="text-xs text-stone-500">Loading your actionable goals...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 p-6">
          <CheckCircle2 className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-800">No Action Items Found</h3>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            {filterStatus !== 'all' || filterCategory !== 'all'
              ? 'Try changing the filters above.'
              : 'Write or dictate a reflection in the Journal tab and MindMirror will extract actionable goals automatically!'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const isCompleted = item.status === 'completed';
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                  isCompleted
                    ? 'bg-stone-50/80 border-stone-200 opacity-75'
                    : 'bg-white border-stone-200 shadow-2xs hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start space-x-3.5 flex-1 min-w-0 pr-4">
                  <button
                    onClick={() => toggleComplete(item)}
                    className="mt-0.5 text-stone-400 hover:text-emerald-600 transition-colors shrink-0"
                    title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Square className="w-5 h-5 text-stone-300 hover:text-emerald-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium leading-snug break-words ${
                        isCompleted ? 'line-through text-stone-400' : 'text-stone-800'
                      }`}
                    >
                      {item.text}
                    </p>

                    <div className="mt-1.5 flex items-center space-x-2 text-[11px] text-stone-400">
                      <span className="capitalize px-2 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">
                        {item.category || 'growth'}
                      </span>
                      <span>•</span>
                      <span>
                        Created {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                      {item.completedAt && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-600">
                            Completed {new Date(item.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => deleteItem(item.id)}
                  className="p-2 text-stone-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                  title="Delete Action Item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
