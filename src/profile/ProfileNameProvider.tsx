import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

const PROFILE_NAME_KEY = '@replyrush/profile-name-v1';
export const DEFAULT_DISPLAY_NAME = 'Ayur';

type ProfileNameContextValue = { displayName: string; nameLoaded: boolean; saveDisplayName: (name: string) => Promise<void> };
const ProfileNameContext = createContext<ProfileNameContextValue | null>(null);

export function ProfileNameProvider({ children }: PropsWithChildren) {
  const [displayName, setDisplayName] = useState(DEFAULT_DISPLAY_NAME);
  const [nameLoaded, setNameLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PROFILE_NAME_KEY)
      .then(value => { if (active && value?.trim()) setDisplayName(value.trim()); })
      .catch(error => console.warn('Could not load ReplyRush display name', error))
      .finally(() => { if (active) setNameLoaded(true); });
    return () => { active = false; };
  }, []);

  const saveDisplayName = async (name: string) => {
    const clean = name.trim();
    if (!clean) throw new Error('Display name cannot be empty.');
    await AsyncStorage.setItem(PROFILE_NAME_KEY, clean);
    setDisplayName(clean);
  };

  const value = useMemo(() => ({ displayName, nameLoaded, saveDisplayName }), [displayName, nameLoaded]);
  return <ProfileNameContext.Provider value={value}>{children}</ProfileNameContext.Provider>;
}

export function useProfileName() {
  const value = useContext(ProfileNameContext);
  if (!value) throw new Error('useProfileName must be used inside ProfileNameProvider');
  return value;
}
