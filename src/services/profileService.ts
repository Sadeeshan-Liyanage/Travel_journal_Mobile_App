import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import { ProfileInput, UserProfile } from '../types';


const profileDoc = (uid: string) => doc(db, 'users', uid);

export function subscribeToProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (message: string) => void,
): Unsubscribe {
  return onSnapshot(
    profileDoc(uid),
    (snap) => onData(snap.exists() ? (snap.data() as UserProfile) : null),
    (err) => onError(err.message),
  );
}


export async function saveProfile(uid: string, data: ProfileInput) {
  await setDoc(profileDoc(uid), { ...data, updatedAt: Date.now() }, { merge: true });
}
