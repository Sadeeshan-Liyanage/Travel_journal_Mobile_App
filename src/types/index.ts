export interface Place {
  latitude: number;
  longitude: number;
  address?: string | null;
}

export interface JournalEntry {
  id: string;
  title: string;
  description: string;


  photoUri: string | null;
  place: Place | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}


export type EntryInput = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>;
