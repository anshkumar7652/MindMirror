import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, signInWithGoogle, signOutUser, onAuthStateChanged, auth, db } from '../lib/firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { UserProfile } from '../types';
import { sanitizePayload } from '../lib/sanitize';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  authError: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError(null);

      if (currentUser) {
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);

          const profileData: UserProfile = {
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName || 'Reflective Journaler',
            photoURL: currentUser.photoURL || null,
            createdAt: userDoc.exists() ? userDoc.data().createdAt : new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          };

          await setDoc(
            userDocRef,
            sanitizePayload({
              ...profileData,
              updatedAt: serverTimestamp(),
            }),
            { merge: true }
          );

          setUserProfile(profileData);
        } catch (err: unknown) {
          console.error('Error syncing user profile to Firestore:', err);
          // If firestore write fails, still construct local profile for UI session
          setUserProfile({
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName || 'Reflective Journaler',
            photoURL: currentUser.photoURL || null,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          });
        }
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      setAuthError(null);
      await signInWithGoogle();
    } catch (err: any) {
      console.error('Sign-in failed:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing. Please try again.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        setAuthError('Another sign-in window was opened.');
      } else {
        setAuthError(err.message || 'Failed to authenticate with Google. Please check your connection.');
      }
    }
  };

  const signOut = async () => {
    try {
      setAuthError(null);
      await signOutUser();
    } catch (err: any) {
      console.error('Sign-out failed:', err);
      setAuthError('Failed to sign out. Please try again.');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signIn,
        signOut,
        authError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
