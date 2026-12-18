import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { updateProfile as updateAuthProfile } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuth } from './AuthContext';
import { ProfileInput, UserProfile } from '../types';
import { saveProfile, subscribeToProfile } from '../services/profileService';

interface ProfileContextValue {
  profile: UserProfile | null;
  loading: boolean;


  displayName: string;
  photoUri: string | null;
  updateProfile: (data: ProfileInput) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeToProfile(
      uid,
      (p) => {
        setProfile(p);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, [uid]);

  const updateProfile = useCallback(
    async (data: ProfileInput) => {
      if (!uid) throw new Error('Not signed in');
      await saveProfile(uid, data);

      if (data.fullName !== undefined && auth.currentUser) {
        await updateAuthProfile(auth.currentUser, { displayName: data.fullName.trim() }).catch(() => {});
      }
    },
    [uid],
  );

  const value = useMemo<ProfileContextValue>(
    () => ({
      profile,
      loading,
      displayName: profile?.fullName?.trim() || user?.displayName || 'Traveller',
      photoUri: profile?.photoUri ?? null,
      updateProfile,
    }),
    [profile, loading, user?.displayName, updateProfile],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
