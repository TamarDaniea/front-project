import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api/favorites';

/**
 * מוסיף או מסיר פריט מהמועדפים של המשתמש.
 * @param {Object} params - פרטי הפעולה.
 * @param {string} params.itemId - מזהה הפריט.
 * @param {boolean} params.isFavorite - האם הפריט כבר במועדפים.
 * @param {string} params.itemType - סוג הפריט ('post' או 'location').
 * @returns {Promise<Object>} - תגובת השרת עם סטטוס חדש.
 */
export const toggleFavoriteStatus = async ({ itemId, itemType, isFavorite }) => {
  try {
    let response;

    if (isFavorite) {
      // אם כבר מועדף → מחיקה
      response = await axios.delete(BASE_URL, {
        data: { item_id: itemId, item_type: itemType },
        withCredentials: true
      });
    } else {
      // אם לא מועדף → הוספה
      response = await axios.post(
        BASE_URL,
        { item_id: itemId, item_type: itemType },
        { withCredentials: true }
      );
    }

    return response.data;
  } catch (error) {
    console.error('❌ Favorites API error:', error.response?.data || error.message);
    throw error; // מחזיר את השגיאה כדי שהקומפוננטה/Redux תוכל לטפל
  }
};

/**
 * מאחזר את רשימת המועדפים של המשתמש הנוכחי.
 * @returns {Promise<Array<Object>>} - מערך של פריטים מועדפים.
 */
export const fetchUserFavorites = async () => {
  const response = await axios.get(BASE_URL, { withCredentials: true });
  return response.data;
};

const favoritesApi = {
  toggleFavoriteStatus,
  fetchUserFavorites,
};

export default favoritesApi;