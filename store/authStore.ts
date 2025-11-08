// store/authStore.ts
import { create } from 'zustand';
import { auth, db } from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { AuthState, User, UserData, CandidateData, HRData } from '@/types';

export const useAuthStore = create<AuthState>((set, get) => ({
  user: typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || 'null') : null,
  userData: typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('userData') || 'null') : null,
  loading: true,
  hasCheckedAuth: false,
  
  signUp: async (email: string, password: string, name: string) => {
    try {
      console.log('Starting signup process...');
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Firebase user created:', user.uid);
      
      const userData: UserData = {
        email: user.email!,
        name: name,
        profileImage: '',
        isOnboarded: false,
        role: '',
        createdAt: new Date(),
        hasCompletedRoleSelection: false,
      };

      console.log('Creating user document in Firestore...');
      await setDoc(doc(db, 'users', user.uid), userData);
      console.log('User document created successfully');

      const mappedUser = mapFirebaseUser(user);
      
      // Store in localStorage
      localStorage.setItem('user', JSON.stringify(mappedUser));
      localStorage.setItem('userData', JSON.stringify(userData));
      
      set({ user: mappedUser, userData, loading: false });

      toast.success('Account created successfully!');
      return { success: true, user: mappedUser };
    } catch (error: any) {
      console.error('Signup error:', error);
      const errorMessage = getFirebaseErrorMessage(error.code);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  signIn: async (email: string, password: string) => {
    try {
      console.log('Starting signin process...');
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      console.log('User signed in:', user.uid);
      
      console.log('Fetching user data from Firestore...');
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      let userData: UserData;
      
      if (userDoc.exists()) {
        userData = userDoc.data() as UserData;
        console.log('User data found:', userData);
      } else {
        console.log('No user document found, creating one...');
        userData = {
          email: user.email!,
          name: user.displayName || '',
          profileImage: user.photoURL || '',
          isOnboarded: false,
          role: '',
          hasCompletedRoleSelection: false,
          createdAt: new Date(),
        };
        await setDoc(doc(db, 'users', user.uid), userData);
      }

      const mappedUser = mapFirebaseUser(user);
      
      // Store in localStorage
      localStorage.setItem('user', JSON.stringify(mappedUser));
      localStorage.setItem('userData', JSON.stringify(userData));
      
      set({ user: mappedUser, userData, loading: false });
      
      toast.success('Welcome back!');
      return { success: true, user: mappedUser };
    } catch (error: any) {
      console.error('Signin error:', error);
      const errorMessage = getFirebaseErrorMessage(error.code);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  signInWithGoogle: async () => {
    try {
      console.log('Starting Google signin...');
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      
      const { user } = await signInWithPopup(auth, provider);
      console.log('Google user signed in:', user.uid);
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      let userData: UserData;
      
      if (!userDoc.exists()) {
        console.log('Creating new user document for Google user...');
        userData = {
          email: user.email!,
          name: user.displayName || '',
          profileImage: user.photoURL || '',
          isOnboarded: false,
          role: '',
          hasCompletedRoleSelection: false,
          createdAt: new Date(),
        };
        await setDoc(doc(db, 'users', user.uid), userData);
      } else {
        userData = userDoc.data() as UserData;
        console.log('Existing user data:', userData);
      }

      const mappedUser = mapFirebaseUser(user);
      
      // Store in localStorage
      localStorage.setItem('user', JSON.stringify(mappedUser));
      localStorage.setItem('userData', JSON.stringify(userData));
      
      set({ user: mappedUser, userData, loading: false });

      toast.success('Signed in with Google!');
      return { success: true, user: mappedUser };
    } catch (error: any) {
      console.error('Google signin error:', error);
      const errorMessage = getFirebaseErrorMessage(error.code);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  forgotPassword: async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent!');
      return { success: true };
    } catch (error: any) {
      console.error('Forgot password error:', error);
      const errorMessage = getFirebaseErrorMessage(error.code);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  signOut: async () => {
    try {
      await signOut(auth);
      
      // Clear localStorage
      localStorage.removeItem('user');
      localStorage.removeItem('userData');
      
      set({ user: null, userData: null, loading: false, hasCheckedAuth: false });
      toast.success('Signed out successfully');
    } catch (error: any) {
      console.error('Signout error:', error);
      toast.error(error.message);
    }
  },

  updateRole: async (uid: string, role: 'candidate' | 'hr') => {
    try {
      console.log('Updating user role:', role);
      await updateDoc(doc(db, 'users', uid), {
        role: role,
        hasCompletedRoleSelection: true
      });
      
      const updatedUserData = { ...get().userData, role, hasCompletedRoleSelection: true };
      
      // Update localStorage
      localStorage.setItem('userData', JSON.stringify(updatedUserData));
      
      set({ userData: updatedUserData });
      
      console.log('User role updated successfully');
      return { success: true };
    } catch (error: any) {
      console.error('Update role error:', error);
      toast.error(error.message);
      return { success: false, error: error.message };
    }
  },

  completeOnboarding: async (uid: string, data: Partial<CandidateData> | Partial<HRData>, role: 'candidate' | 'hr') => {
    try {
      console.log('Starting onboarding completion...');
      const updateData: Partial<UserData> = {
        isOnboarded: true,
        name: (data as any).fullName || (data as any).name || '',
        profileImage: (data as any).profileImage || (data as any).companyLogo || '',
        role: role,
        hasCompletedRoleSelection: true,
        updatedAt: new Date()
      };

      console.log('Updating user document...');
      await updateDoc(doc(db, 'users', uid), updateData);

      const collectionName = role === 'candidate' ? 'candidates' : 'hr';
      const roleData = {
        ...data,
        userId: uid,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      console.log('Creating role-specific document...');
      await setDoc(doc(db, collectionName, uid), roleData);

      const userDoc = await getDoc(doc(db, 'users', uid));
      const updatedUserData = userDoc.data() as UserData;
      
      // Update localStorage
      localStorage.setItem('userData', JSON.stringify(updatedUserData));
      
      set({ userData: updatedUserData });

      console.log('Onboarding completed successfully');
      toast.success(`Welcome to Prashne${role === 'hr' ? ' HR Suite' : ''}! 🎉`);
      return { success: true };
    } catch (error: any) {
      console.error('Onboarding error:', error);
      toast.error(error.message);
      return { success: false, error: error.message };
    }
  },

  checkAuthState: () => {
    set({ loading: true });
    console.log('Starting auth state check...');
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          console.log('User found, fetching data...');
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserData;
            console.log('User data loaded:', userData);
            
            const mappedUser = mapFirebaseUser(user);
            
            // Update localStorage
            localStorage.setItem('user', JSON.stringify(mappedUser));
            localStorage.setItem('userData', JSON.stringify(userData));
            
            set({ 
              user: mappedUser, 
              userData,
              loading: false,
              hasCheckedAuth: true
            });
          } else {
            console.log('No user document found');
            localStorage.removeItem('user');
            localStorage.removeItem('userData');
            set({ user: null, userData: null, loading: false, hasCheckedAuth: true });
          }
        } catch (error) {
          console.error('Auth state check error:', error);
          localStorage.removeItem('user');
          localStorage.removeItem('userData');
          set({ user: null, userData: null, loading: false, hasCheckedAuth: true });
        }
      } else {
        console.log('No user authenticated');
        localStorage.removeItem('user');
        localStorage.removeItem('userData');
        set({ user: null, userData: null, loading: false, hasCheckedAuth: true });
      }
    });

    return unsubscribe;
  }
}));

// Helper functions
function mapFirebaseUser(user: FirebaseUser): User {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL
  };
}

function getFirebaseErrorMessage(errorCode: string): string {
  const errorMessages: { [key: string]: string } = {
    'auth/invalid-email': 'Invalid email address',
    'auth/user-disabled': 'This account has been disabled',
    'auth/user-not-found': 'No account found with this email',
    'auth/wrong-password': 'Incorrect password',
    'auth/email-already-in-use': 'An account with this email already exists',
    'auth/weak-password': 'Password should be at least 6 characters',
    'auth/network-request-failed': 'Network error. Please check your connection',
    'auth/too-many-requests': 'Too many attempts. Please try again later',
    'auth/operation-not-allowed': 'This operation is not allowed. Contact support.',
    'auth/requires-recent-login': 'Please log in again to complete this action',
    'permission-denied': 'Access denied. Please check your permissions.',
  };
  
  return errorMessages[errorCode] || 'An error occurred. Please try again.';
}