// src/components/SignUpForm.jsx
import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  createUserWithEmailAndPassword,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { auth } from '../firebase.js';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../layouts/AuthLayout';
import userService from '../api/userService'; // ✅ ייבוא שירות המשתמשים
// import {
//   ExclamationCircleIcon,
//   CheckCircleIcon,
//   EyeIcon,
//   EyeSlashIcon,
// } from '@heroicons/react/24/outline';
// // import {
//   LoginIcon,
//   UserAddIcon
// } from '@heroicons/react/solid';


const SignUpForm = ({ onSignInClick }) => {
  // --- State Variables ---
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  // סיסמה לא נשמרת יותר ב-state מכיוון ש-Firebase מטפל בזה.
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Error and Success Messages
  const [fullNameError, setFullNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Email Domain Suggestion States
  const [emailDomainSuggestion, setEmailDomainSuggestion] = useState('');
  const [showDomainSuggestion, setShowDomainSuggestion] = useState(false);
  const emailInputRef = useRef(null);

  const navigate = useNavigate();
  const { setCurrentUser } = useContext(AuthContext);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setIsSigningUp(true);
    setGeneralError('');
    setSuccessMessage('');

    // אימות נתונים בסיסי
    let isValid = true;
    if (password.length < 6) {
      setPasswordError('הסיסמה צריכה להיות באורך 6 תווים לפחות.');
      isValid = false;
    }
    if (password !== confirmPassword) {
      setConfirmPasswordError('הסיסמאות אינן תואמות.');
      isValid = false;
    }
    if (!fullName || fullName.trim().length < 2) {
      setFullNameError('שם מלא חייב להכיל לפחות 2 תווים.');
      isValid = false;
    }
    if (!email) {
      setEmailError('כתובת דוא"ל נדרשת.');
      isValid = false;
    }

    if (!isValid) {
      setIsSigningUp(false);
      return;
    }

    try {
      // 1. קביעת מדיניות ההתמדה של Firebase
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );

      // 2. יצירת משתמש ב-Firebase
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 3. עדכון שם המשתמש בפרופיל Firebase
      await updateProfile(user, { displayName: fullName });

      // 4. שליחת נתוני המשתמש לבאקאנד באמצעות ה-ID Token
      const idToken = await user.getIdToken();
      // שליחת ה-idToken + נתוני המשתמש לשרת
      const response = await userService.createBackendUser(idToken, {
        name: fullName,
        email
      });

      if (response.success) {
        setSuccessMessage('ההרשמה הסתיימה בהצלחה!');
        setTimeout(() => {
          navigate('/');
        }, 2000);
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Error during sign up:', error);
      let errorMessage = 'אירעה שגיאה. נסה/י שוב.';

      if (error.code) {
        switch (error.code) {
          case 'auth/email-already-in-use':
            errorMessage = 'כתובת דוא"ל זו כבר בשימוש.';
            break;
          case 'auth/invalid-email':
            errorMessage = 'כתובת דוא"ל אינה תקינה.';
            break;
          case 'auth/weak-password':
            errorMessage = 'הסיסמה צריכה להיות באורך 6 תווים לפחות.';
            break;
          case 'auth/network-request-failed':
            errorMessage = 'שגיאת רשת. אנא בדוק/י את החיבור שלך.';
            break;
          default:
            errorMessage = `שגיאת Firebase: ${error.message}`;
            break;
        }
      }

      setGeneralError(errorMessage);
    } finally {
      setIsSigningUp(false);
    }
  };

  // --- קוד לבדיקת דוא"ל והצעות ---
  const emailDomains = [
    'gmail.com',
    'yahoo.com',
    'outlook.com',
    'hotmail.com',
    'aol.com',
    'walla.co.il',
    'bezeqint.net',
    'netvision.net.il',
  ];

  const handleEmailChange = (e) => {
    const inputValue = e.target.value;
    setEmail(inputValue);
    setEmailError('');

    const parts = inputValue.split('@');
    if (parts.length === 2 && parts[1]) {
      const inputDomain = parts[1].toLowerCase();
      const matchingDomain = emailDomains.find(domain =>
        domain.startsWith(inputDomain) && domain !== inputDomain
      );

      if (matchingDomain) {
        setEmailDomainSuggestion(matchingDomain);
        setShowDomainSuggestion(true);
      } else {
        setShowDomainSuggestion(false);
      }
    } else {
      setShowDomainSuggestion(false);
    }
  };

  const handleSuggestionClick = () => {
    const parts = email.split('@');
    setEmail(`${parts[0]}@${emailDomainSuggestion}`);
    setShowDomainSuggestion(false);
    emailInputRef.current.focus();
  };

  // --- HTML Output ---
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 p-4 font-inter">
      <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-lg">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">צור/צרי חשבון חדש</h2>
        <form onSubmit={handleSignUp} className="space-y-6">
          {/* Full Name Field */}
          <div>
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="fullName">
              שם מלא
            </label>
            <input
              className={`shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-golden-brown-light ${fullNameError ? 'border-red-500' : 'border-gray-300'}`}
              id="fullName"
              type="text"
              placeholder="הזן את שמך המלא"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); setFullNameError(''); }}
              aria-invalid={!!fullNameError}
              aria-describedby="fullNameError"
            />
            {fullNameError && (
              <p className="text-red-500 text-xs mt-2 flex items-center">
                <ExclamationCircleIcon className="h-4 w-4 mr-1" />
                {fullNameError}
              </p>
            )}
          </div>

          {/* Email Field */}
          <div>
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="email">
              כתובת דוא"ל
            </label>
            <input
              className={`shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-golden-brown-light ${emailError ? 'border-red-500' : 'border-gray-300'}`}
              id="email"
              type="email"
              placeholder="הזן כתובת דוא''ל"
              value={email}
              onChange={handleEmailChange}
              ref={emailInputRef}
              aria-invalid={!!emailError}
              aria-describedby="emailError"
            />
            {emailError && (
              <p className="text-red-500 text-xs mt-2 flex items-center">
                <ExclamationCircleIcon className="h-4 w-4 mr-1" />
                {emailError}
              </p>
            )}
            {showDomainSuggestion && (
              <p className="text-sm mt-2">
                התכוונת ל-
                <span className="text-golden-brown-dark font-semibold cursor-pointer" onClick={handleSuggestionClick}>
                  @{emailDomainSuggestion}
                </span>
                ?
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="password">
              סיסמה
            </label>
            <input
              className={`shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-golden-brown-light ${passwordError ? 'border-red-500' : 'border-gray-300'}`}
              id="password"
              type="password"
              placeholder="הזן סיסמה"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }}
              aria-invalid={!!passwordError}
              aria-describedby="passwordError"
            />
            {passwordError && (
              <p className="text-red-500 text-xs mt-2 flex items-center">
                <ExclamationCircleIcon className="h-4 w-4 mr-1" />
                {passwordError}
              </p>
            )}
          </div>

          {/* Confirm Password Field */}
          <div>
            <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="confirmPassword">
              אימות סיסמה
            </label>
            <input
              className={`shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-golden-brown-light ${confirmPasswordError ? 'border-red-500' : 'border-gray-300'}`}
              id="confirmPassword"
              type="password"
              placeholder="הזן סיסמה שוב"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setConfirmPasswordError(''); }}
              aria-invalid={!!confirmPasswordError}
              aria-describedby="confirmPasswordError"
            />
            {confirmPasswordError && (
              <p className="text-red-500 text-xs mt-2 flex items-center">
                <ExclamationCircleIcon className="h-4 w-4 mr-1" />
                {confirmPasswordError}
              </p>
            )}
          </div>
          
          {/* Checkbox "Remember Me" */}
          <div className="flex items-center">
            <input
              id="rememberMe"
              name="rememberMe"
              type="checkbox"
              className="h-4 w-4 text-golden-brown-dark focus:ring-golden-brown-dark border-gray-300 rounded"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-900 font-semibold">
              זכור אותי
            </label>
          </div>

          {/* General Error Message */}
          {generalError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md relative text-center" role="alert">
              <span className="block sm:inline">{generalError}</span>
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-md relative text-center" role="alert">
              <span className="block sm:inline">{successMessage}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className={`w-full bg-golden-brown text-white font-bold py-2.5 px-8 rounded-lg hover:bg-golden-brown-dark focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light transition duration-200 ${isSigningUp ? 'opacity-70 cursor-not-allowed' : ''}`}
            disabled={isSigningUp}
            aria-label="Create a new account"
          >
            {isSigningUp ? (
              <svg className="animate-spin h-5 w-5 text-white mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              'צור/צרי חשבון'
            )}
          </button>
        </form>

        <p className="text-center text-gray-600 text-sm mt-6">
          כבר יש לך חשבון?{' '}
          <Link to="/signin" className="font-semibold text-golden-brown hover:underline">
            התחבר/י
          </Link>
        </p>
      </div>
    </div>
  );
};

export default SignUpForm;
