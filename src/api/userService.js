import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api';

/**
 * מאחזר את פרטי הפרופיל של משתמש לפי ה-ID שלו.
 */
const fetchUserById = async (userId) => {
  const response = await axios.get(`${BASE_URL}/users/${userId}`);
  return response.data;
};

/**
 * מאחזר סיכום פעילות של משתמש לפי ה-ID שלו.
 */
const fetchUserActivitySummary = async (userId) => {
  const response = await axios.get(`${BASE_URL}/users/${userId}/actions`);
  return response.data;
};

/**
 * מעדכן את פרופיל המשתמש.
 */
const updateUserProfile = async ({ userId, userData }) => {
  const response = await axios.put(`${BASE_URL}/users/${userId}`, userData);
  return response.data;
};

/**
 * מסנכרן (יוצר או מעדכן) משתמש ב-backend.
 */
const syncUserWithBackend = async (email, password) => {
  const response = await axios.post(`${BASE_URL}/users/login`, { email, password });
  return response.data;
};

/**
 * יוצר משתמש חדש ב-backend.
 */
const createBackendUser = async (idToken, userData) => {
  const response = await axios.post(`${BASE_URL}/users`, { idToken, ...userData });
  return response.data;
};

/**
 * מאחזר את היסטוריית הפעילות של משתמש.
 */
const fetchUserHistory = async (userId) => {
  const response = await axios.get(`${BASE_URL}/users/${userId}/history`);
  return response.data;
};

const userService = {
  fetchUserById,
  fetchUserActivitySummary,
  updateUserProfile,
  syncUserWithBackend,
  createBackendUser,
  fetchUserHistory,
};

export default userService;