// favoritesApi.js
import axios from 'axios';

const BASE_URL = 'http://localhost:3001/api/favorites';

/**
 * מוסיף או מסיר פריט מהמועדפים של המשתמש.
 * @param {Object} params - פרטי הפעולה.
 * @param {string} params.itemId - מזהה הפריט.
 * @param {string} params.userId - מזהה המשתמש.
 * @param {boolean} params.isFavorite - האם הפריט כבר במועדפים.
 * @returns {Promise<Object>} - תגובת השרת עם סטטוס חדש.
 */
export const toggleFavoriteStatus = async ({ itemId, userId, isFavorite }) => {
  let response;
  if (isFavorite) {
    response = await axios.delete(`${BASE_URL}/${userId}/${itemId}`);
  } else {
    response = await axios.post(BASE_URL, { user_id: userId, item_id: itemId });
  }
  return response.data;
};

/**
 * מאחזר את רשימת המועדפים של המשתמש.
 * @param {string} userId - מזהה המשתמש.
 * @returns {Promise<Array<Object>>} - מערך של פריטים מועדפים.
 */
export const fetchUserFavorites = async (userId) => {
  const response = await axios.get(`${BASE_URL}/user/${userId}`);
  return response.data;
};

const favoritesApi = {
  toggleFavoriteStatus,
  fetchUserFavorites,
};

export default favoritesApi;