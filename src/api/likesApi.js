import axios from 'axios';
const BASE_URL = 'http://localhost:3000/api';

/**
 * מבצע לייק או ביטול לייק לפריט.
 * @param {Object} params - פרמטרים לפעולה.
 * @param {string} params.itemId - ה-ID של הפריט.
 * @param {string} params.itemType - סוג הפריט ('post', 'location', וכו').
 * @param {boolean} params.isLiked - האם הפריט כבר אהוב על ידי המשתמש.
 * @returns {Promise<Object>} - אובייקט המכיל את ה-itemId, סך הלייקים החדש, וסטטוס הלייק החדש.
 */
export const toggleVote = async ({ itemId, itemType, isLiked }) => {
  if (isLiked) { // אם כבר אהוב, שלח DELETE כדי לבטל לייק
    // משתמשים בראוט הנכון של השרת
    await axios.delete(`${BASE_URL}/votes/${itemType}/${itemId}`, {
      withCredentials: true
    });
  } else { // אם לא אהוב, שלח POST כדי להוסיף לייק
    // שולחים את ערך ההצבעה ב-body של הבקשה
    await axios.post(`${BASE_URL}/votes`, {
      item_id: itemId,
      item_type: itemType,
      value: 1 // 1 עבור לייק
    }, {
      withCredentials: true
    });
  }

  // מכיוון שהשרת לא מחזיר את totalLikes, אנחנו מבצעים קריאה נוספת
  const totalLikes = await fetchSinglePublicLikeCount({ itemId, itemType });

  return { itemId, totalLikes, newLikedStatus: !isLiked };
};

/**
 * מאחזר את רשימת הפריטים שהמשתמש אהב.
 * @returns {Promise<Array<Object>>} - מערך של אובייקטים { itemId, itemType }.
 */
export const fetchUserLikes = async () => {
  // השתמש בראוט החדש והבטוח יותר
  const response = await axios.get(`${BASE_URL}/votes/my-votes`, { withCredentials: true });
  return response.data.votes;
};
/**
 * מאחזר את ספירות הלייקים הציבוריות עבור מספר פריטים.
 * (זו הפונקציה המקורית, שמאחזרת מפה של לייקים עבור מספר ID-ים).
 * @param {Object} params - פרמטרים לבקשה.
 * @param {Array<string>} params.itemIds - מערך של ID-ים של פריטים.
 * @param {string} params.itemType - סוג הפריט.
 * @returns {Promise<Object>} - מפה { itemId: totalLikes }.
 */
export const fetchPublicLikesCounts = async ({ itemIds, itemType }) => {
  const response = await axios.get(`${BASE_URL}/likes/public-counts`, {
    params: {
      itemIds: itemIds.join(','), // שלח את ה-IDs כסטרינג מופרד בפסיקים
      itemType: itemType
    }
  });
  return response.data; // השרת אמור להחזיר אובייקט כמו { itemId: totalLikes }
};

/**
 * מאחזר את ספירת הלייקים הציבורית עבור פריט בודד.
 * (זו הפונקציה החדשה ש-PlaceDetail.jsx ישתמש בה).
 * @param {Object} params - פרמטרים לבקשה.
 * @param {string} params.itemId - ה-ID של הפריט.
 * @param {string} params.itemType - סוג הפריט.
 * @returns {Promise<number>} - ספירת הלייקים הכוללת (totalLikes).
 */
export const fetchSinglePublicLikeCount = async ({ itemId, itemType }) => {
  const response = await axios.get(`${BASE_URL}/votes/${itemType}/${itemId}/count`);
  return response.data.count; // מחזיר את מספר הלייקים
};



const likesApi = {
  toggleVote,
  fetchUserLikes,
  fetchPublicLikesCounts, // ✅ נשארת הפונקציה המקורית
  fetchSinglePublicLikeCount, // ✅ נוספת הפונקציה החדשה
};

export default likesApi;