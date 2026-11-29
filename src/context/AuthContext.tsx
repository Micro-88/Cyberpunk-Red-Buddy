import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, formatAuthEmail } from '../services/supabase';

export interface AuthUser {
  id: string;
  username: string;
  email?: string;
  isGuest?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  signUp: (username: string, password: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  bypassAsGuest: (handle?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USER_KEY = 'cyberpunk_red_active_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize session
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error) {
            console.warn('[Supabase Auth] Session fetch error:', error.message);
          } else if (session?.user && mounted) {
            const rawUsername = session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'OPERATIVE';
            setUser({
              id: session.user.id,
              username: rawUsername,
              email: session.user.email,
              isGuest: false
            });
          }

          // Subscribe to auth changes
          const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              const rawUsername = session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'OPERATIVE';
              setUser({
                id: session.user.id,
                username: rawUsername,
                email: session.user.email,
                isGuest: false
              });
            } else {
              setUser(null);
            }
          });

          return () => {
            authListener.subscription.unsubscribe();
          };
        } else {
          // Check local storage for mock user session
          const savedMockUser = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
          if (savedMockUser && mounted) {
            try {
              const parsed = JSON.parse(savedMockUser);
              setUser(parsed);
            } catch {
              localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
            }
          }
        }
      } catch (err) {
        console.warn('[Auth] Init failure:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    initAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async (username: string, password: string): Promise<{ error?: string }> => {
    const cleanUsername = username.trim();
    if (!cleanUsername) return { error: 'Please enter your handle / username.' };
    if (!password) return { error: 'Please enter your password.' };

    if (isSupabaseConfigured && supabase) {
      const email = formatAuthEmail(cleanUsername);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        const handle = data.user.user_metadata?.username || cleanUsername;
        setUser({
          id: data.user.id,
          username: handle,
          email: data.user.email,
          isGuest: false
        });
      }
      return {};
    } else {
      // Mock / Offline mode fallback
      const mockUser: AuthUser = {
        id: 'local-' + cleanUsername.toLowerCase().replace(/\s+/g, '-'),
        username: cleanUsername,
        isGuest: false
      };
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(mockUser));
      setUser(mockUser);
      return {};
    }
  };

  const signUp = async (username: string, password: string): Promise<{ error?: string; message?: string }> => {
    const cleanUsername = username.trim();
    if (!cleanUsername) return { error: 'Please choose an operative handle / username.' };
    if (cleanUsername.length < 3) return { error: 'Handle must be at least 3 characters long.' };
    if (!password) return { error: 'Password is required.' };
    if (password.length < 6) return { error: 'Password must be at least 6 characters long.' };

    if (isSupabaseConfigured && supabase) {
      const email = formatAuthEmail(cleanUsername);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: cleanUsername
          }
        }
      });

      if (error) {
        return { error: error.message };
      }

      // Check if session was created immediately or requires email confirm
      if (data.session && data.user) {
        setUser({
          id: data.user.id,
          username: cleanUsername,
          email: data.user.email,
          isGuest: false
        });
        return { message: 'Operative registration successful! Link established.' };
      } else {
        // In case email confirmation is left ON in Supabase
        return {
          message: 'Account created! If email confirmation is enabled in your Supabase dashboard, confirm it or turn off "Confirm Email" in Auth Settings for instant login.'
        };
      }
    } else {
      // Mock / Offline mode fallback
      const mockUser: AuthUser = {
        id: 'local-' + cleanUsername.toLowerCase().replace(/\s+/g, '-'),
        username: cleanUsername,
        isGuest: false
      };
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(mockUser));
      setUser(mockUser);
      return { message: 'Operative registered locally! (Supabase credentials not configured)' };
    }
  };

  const signOut = async (): Promise<void> => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
    setUser(null);
  };

  const bypassAsGuest = (handle: string = 'GUEST_OPERATIVE') => {
    const guestUser: AuthUser = {
      id: 'guest-' + Date.now(),
      username: handle,
      isGuest: true
    };
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(guestUser));
    setUser(guestUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isConfigured: isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        bypassAsGuest
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
