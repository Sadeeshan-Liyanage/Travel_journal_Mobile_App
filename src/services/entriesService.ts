import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { EntryInput, JournalEntry } from '../types';

// Each user owns a sub-collection: users/{uid}/entries/{entryId}
// (no composite index needed, and security rules stay simple)
const entriesCol = (uid: string) => collection(db, 'users', uid, 'entries');
const entryDoc = (uid: string, id: string) => doc(db, 'users', uid, 'entries', id);

export function subscribeToEntries(
  uid: string,
  onData: (entries: JournalEntry[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(entriesCol(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) =>
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          // Entries saved before multi-photo support only have `photoUri`.
          const photos: string[] = Array.isArray(data.photos) ? data.photos : data.photoUri ? [data.photoUri] : [];
          return { ...data, id: d.id, photos } as JournalEntry;
        }),
      ),
    (err) => onError(err.message),
  );
}

// CREATE
export async function createEntry(uid: string, input: EntryInput) {
  const now = Date.now();
  await addDoc(entriesCol(uid), { ...input, createdAt: now, updatedAt: now });
}

// UPDATE
export async function updateEntry(uid: string, id: string, input: Partial<EntryInput>) {
  await updateDoc(entryDoc(uid, id), { ...input, updatedAt: Date.now() });
}

// DELETE
export async function deleteEntry(uid: string, id: string) {
  await deleteDoc(entryDoc(uid, id));
}
