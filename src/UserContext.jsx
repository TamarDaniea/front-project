import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

// יצירת קונטקסט
export const UserContext = createContext(null);

// הגדרות Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBg-h2SQj_CqqiKpQlRSrxIeUNQGF6MzuI",
  authDomain: "shalom-ffa67.firebaseapp.com",
  projectId: "shalom-ffa67",
  storageBucket: "shalom-ffa67.firebasestorage.app",
  messagingSenderId: "520151164303",
  appId: "1:520151164303:web:3f0c8e64525f398b43d7fa",
  measurementId: "G-24XNTSKKQ6"
};

// אתחול Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// קומפוננטת Provider
export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // מאזין לשינויים במצב האימות של Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const idToken = await user.getIdToken();
        let userName = user.displayName || user.email;
        let userRole = 'user';

        try {
          // שליחת פרטי המשתמש לשרת ליצירה/עדכון במסד
          const response = await axios.post('http://localhost:3000/api/users', {
            idToken,
            name: userName,
            role: userRole
          });

          if (response.data.user) {
            userName = response.data.user.name || userName;
            userRole = response.data.user.role || userRole;
          }

          console.log('User data sent/updated on backend:', response.data.user);
        } catch (error) {
          console.error('Failed to send user data to backend:', error);
        }

        setCurrentUser({
          id: user.uid,
          name: userName,
          email: user.email,
          role: userRole
        });

      } else {
        setCurrentUser(null);
      }

      setLoadingUser(false);
    });

    return () => unsubscribe();
  }, []);

  // פונקציית רישום משתמש חדש
  const signUp = async (email, password, fullName) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const idToken = await user.getIdToken();

      // שליחת פרטי המשתמש לשרת
      const response = await axios.post('http://localhost:3000/api/users', {
        idToken,
        name: fullName,
        role: 'user'
      });

      setCurrentUser({
        id: user.uid,
        name: fullName,
        email: user.email,
        role: 'user'
      });

      return { success: true, user: response.data.user };
    } catch (error) {
      console.error("SignUp error:", error);
      return { success: false, error: error.message };
    }
  };

  // פונקציית התחברות קיימת
  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: userCredential.user };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  };

  // פונקציית התנתקות
  const logout = async () => {
    try {
      await signOut(auth);
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  };

  // מסך טעינה בזמן שהמשתמש נטען
  if (loadingUser) {
    return (
      <div className="fixed inset-0 bg-gray-100 flex items-center justify-center z-50">
        <p className="text-lg text-gray-700"> ... נתונים נטענים, אנא המתן</p>
      </div>
    );
  }

  return (
    <UserContext.Provider value={{ currentUser, signUp, login, logout }}>
      {children}
    </UserContext.Provider>
  );
};
