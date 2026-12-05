import { createContext, useContext, useEffect, useState } from 'react';
import { fetchProfile } from '../api';

const USER_ID_KEY = 'reachout_user_id';
const SELECTED_FOUNDER_KEY = 'reachout_selected_founder_id';

const UserContext = createContext(null);

// Provides shared user profile state and localStorage persistence across all 5 stepper pages
export function UserProvider({ children }) {
  const [userId, setUserId] = useState(() => localStorage.getItem(USER_ID_KEY) || '');
  const [selectedFounderId, setSelectedFounderId] = useState(
    () => localStorage.getItem(SELECTED_FOUNDER_KEY) || ''
  );
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);

  // Hydrates the user profile from the API whenever a saved userId exists
  useEffect(() => {
    if (!userId) {
      setUser(null);
      return;
    }

    let active = true;
    setLoadingUser(true);

    fetchProfile(userId)
      .then((loadedUser) => {
        if (active) setUser(loadedUser);
      })
      .catch(() => {
        // Clear stale localStorage ID if the database record no longer exists
        if (active) {
          localStorage.removeItem(USER_ID_KEY);
          setUserId('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoadingUser(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  // Saves the active user document and persists userId to localStorage
  function saveSessionUser(savedUser) {
    if (!savedUser || !savedUser._id) return;
    localStorage.setItem(USER_ID_KEY, savedUser._id);
    setUserId(savedUser._id);
    setUser(savedUser);
  }

  // Stores the currently inspected founderId so Step 3 and Step 4 stay linked across refreshes
  function selectFounder(founderId) {
    if (founderId) {
      localStorage.setItem(SELECTED_FOUNDER_KEY, founderId);
      setSelectedFounderId(founderId);
    }
  }

  // Clears the current local session so a student can start fresh
  function clearSession() {
    localStorage.removeItem(USER_ID_KEY);
    localStorage.removeItem(SELECTED_FOUNDER_KEY);
    setUserId('');
    setSelectedFounderId('');
    setUser(null);
  }

  return (
    <UserContext.Provider
      value={{
        userId,
        user,
        loadingUser,
        selectedFounderId,
        saveSessionUser,
        selectFounder,
        clearSession,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

// Custom hook for reading UserContext cleanly inside pages and components
export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUser must be used inside UserProvider');
  }
  return ctx;
}
