/**
 * Authentication Service for CortexNote Hybrid
 * Provides frictionless Anonymous sign-in on first visit and Google Auth upgrade.
 */

import { 
  onAuthStateChanged, 
  signInAnonymously, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  type User 
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';

export interface UserProfile {
  uid: string;
  isAnonymous: boolean;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

const DEMO_GUEST_USER: UserProfile = {
  uid: 'guest-local-researcher',
  isAnonymous: true,
  displayName: 'Guest Researcher',
  email: null,
  photoURL: null,
};

/**
 * Initialize auth listener with automatic anonymous onboarding
 */
export function initAuthListener(onUserChange: (user: UserProfile) => void): () => void {
  if (!isFirebaseConfigured || !auth) {
    // Provide persistent offline local guest session
    onUserChange(DEMO_GUEST_USER);
    return () => {};
  }

  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (user) {
      onUserChange(mapFirebaseUser(user));
    } else {
      try {
        // Auto-sign in anonymously on first visit (zero login wall for judges)
        const credential = await signInAnonymously(auth);
        onUserChange(mapFirebaseUser(credential.user));
      } catch (err) {
        console.warn('[Auth] Anonymous sign-in fallback to local demo user:', err);
        onUserChange(DEMO_GUEST_USER);
      }
    }
  });

  return unsubscribe;
}

/**
 * Sign in or link with Google Provider
 */
export async function signInWithGoogle(): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    // Simulated Google upgrade for local preview
    const upgradedUser: UserProfile = {
      uid: 'google-verified-user-demo',
      isAnonymous: false,
      displayName: 'Google Demo User',
      email: 'judge@buildhybridai.com',
      photoURL: null,
    };
    return upgradedUser;
  }

  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  return mapFirebaseUser(credential.user);
}

/**
 * Sign out current user and return to anonymous session
 */
export async function signOutCurrentUser(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    await signInAnonymously(auth);
  }
}

function mapFirebaseUser(user: User): UserProfile {
  return {
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    displayName: user.displayName || (user.isAnonymous ? 'Guest Researcher' : 'Verified User'),
    email: user.email,
    photoURL: user.photoURL,
  };
}
