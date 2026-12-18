import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { EntryInput, JournalEntry } from '../types';
import {
  createEntry,
  deleteEntry,
  subscribeToEntries,
  updateEntry,
} from '../services/entriesService';

interface EntriesContextValue {
  entries: JournalEntry[];
  loading: boolean;
  error: string | null;
  addEntry: (input: EntryInput) => Promise<void>;
  editEntry: (id: string, input: EntryInput) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  getEntry: (id: string) => JournalEntry | undefined;
}

const EntriesContext = createContext<EntriesContextValue | undefined>(undefined);

export function EntriesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid;

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Real-time listener: Firestore pushes every change, so the UI never needs manual refetching.
  useEffect(() => {
    if (!uid) {
      setEntries([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    const unsub = subscribeToEntries(
      uid,
      (list) => {
        setEntries(list);
        setError(null);
        setLoading(false);
      },
      (msg) => {
        setError(msg);
        setLoading(false);
      },
    );
    return unsub;
  }, [uid]);

  const addEntry = useCallback(
    async (input: EntryInput) => {
      if (!uid) throw new Error('Not signed in');
      await createEntry(uid, input);
    },
    [uid],
  );

  const editEntry = useCallback(
    async (id: string, input: EntryInput) => {
      if (!uid) throw new Error('Not signed in');
      await updateEntry(uid, id, input);
    },
    [uid],
  );

  const removeEntry = useCallback(
    async (id: string) => {
      if (!uid) throw new Error('Not signed in');
      await deleteEntry(uid, id);
    },
    [uid],
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      if (!uid) return;
      const current = entries.find((e) => e.id === id);
      if (current) await updateEntry(uid, id, { favorite: !current.favorite });
    },
    [uid, entries],
  );

  const getEntry = useCallback((id: string) => entries.find((e) => e.id === id), [entries]);

  const value = useMemo(
    () => ({ entries, loading, error, addEntry, editEntry, removeEntry, toggleFavorite, getEntry }),
    [entries, loading, error, addEntry, editEntry, removeEntry, toggleFavorite, getEntry],
  );

  return <EntriesContext.Provider value={value}>{children}</EntriesContext.Provider>;
}

export function useEntries() {
  const ctx = useContext(EntriesContext);
  if (!ctx) throw new Error('useEntries must be used inside <EntriesProvider>');
  return ctx;
}
