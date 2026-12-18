export interface Place {
  latitude: number;
  longitude: number;
  address?: string | null;
}

export interface JournalEntry {
  id: string;
  title: string;
  description: string;
  /** compressed images as data:image/jpeg;base64,... (max 5) */
  photos: string[];
  place: Place | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

/** What the form sends; id and timestamps are added by the service. */
export type EntryInput = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>;

/** Extra profile details, stored in Firestore at users/{uid} */
export interface UserProfile {
  fullName: string;
  phone: string;
  bio: string;
  /** compressed avatar as a data:image/jpeg;base64,... URI */
  photoUri: string | null;
  updatedAt: number;
}

export type ProfileInput = Partial<Omit<UserProfile, 'updatedAt'>>;
