import axios from 'axios';
import postsApi from './postsApi';     // ייבוא postsApi לפרסום פוסטים
import locationsApi from './locationsApi'; // ייבוא locationsApi לפרסום מיקומים

const BASE_URL = 'http://localhost:3001/api'; // בסיס URL כללי ל-API

/**
 * מאחזר טיוטות של משתמש ספציפי.
 * @param {string} userId - ה-ID של המשתמש.
 * @returns {Promise<Array<Object>>} - מערך של אובייקטי טיוטות.
 */
export const fetchUserDrafts = async (userId) => {
  const response = await axios.get(`${BASE_URL}/user/${userId}/drafts`);
  // מיון טיוטות לפי updated_at או created_at, החדש ביותר ראשון
  const sortedDrafts = response.data.sort((a, b) => {
    const dateA = new Date(a.updated_at || a.created_at);
    const dateB = new Date(b.updated_at || b.created_at);
    return dateB - dateA;
  });
  return sortedDrafts;
};

/**
 * מוחק טיוטה ספציפית מהשרת.
 * @param {string} draftId - ה-ID של הטיוטה למחיקה.
 * @returns {Promise<void>}
 */
export const deleteDraft = async (draftId) => {
  await axios.delete(`${BASE_URL}/drafts/${draftId}`);
};

/**
 * מפרסם טיוטה כפוסט או מיקום.
 * @param {Object} draft - אובייקט הטיוטה לפרסום.
 * @param {string} userId - ה-ID של המשתמש המפרסם.
 * @returns {Promise<Object>} - אובייקט הפריט שפורסם.
 * @throws {Error} אם סוג הטיוטה אינו נתמך או הפרסום נכשל.
 */
export const publishDraft = async (draft, userId) => {
  let publishedItem;

  // הכנת נתוני הטופס עבור פרסום
  const formData = new FormData();
  formData.append('user_id', userId);

  // הוספת תמונות קיימות מהטיוטה (אם יש)
  if (draft.data.images && draft.data.images.length > 0) {
    formData.append('existing_images', JSON.stringify(draft.data.images));
  }

  // טיפול בפרסום לפי סוג הטיוטה
  if (draft.type === 'post') {
    formData.append('title', draft.data.title || '');
    formData.append('content', draft.data.content || '');
    formData.append('location_id', draft.data.location_id || '');
    formData.append('category_id', draft.data.category_id || '');
    formData.append('created_at', new Date().toISOString()); // הוספת תאריך יצירה

    // ✅ שימוש ב-postsApi.addPost
    publishedItem = await postsApi.addPost(formData); // postsApi.addPost כבר מטפל ב-FormData
  } else if (draft.type === 'location') {
    formData.append('name', draft.data.name || '');
    formData.append('description', draft.data.description || '');
    formData.append('category_id', draft.data.category_id || '');
    formData.append('lat', draft.data.lat || '');
    formData.append('lng', draft.data.lng || '');
    formData.append('city', draft.data.city || '');
    formData.append('area', draft.data.area || '');
    formData.append('country', draft.data.country || '');
    formData.append('restaurantType', draft.data.restaurantType || '');
    formData.append('kosherAuthority', draft.data.kosherAuthority || '');
    formData.append('kosherAuthorityOther', draft.data.kosherAuthorityOther || '');
    formData.append('customCategoryName', draft.data.customCategoryName || '');

    // ✅ שימוש ב-locationsApi.addLocation
    publishedItem = await locationsApi.addLocation(formData); // locationsApi.addLocation כבר מטפל ב-FormData
  } else {
    throw new Error('סוג טיוטה לא נתמך לפרסום.');
  }

  // אם הפרסום הצליח, מחק את הטיוטה
  await deleteDraft(draft.id); // קריאה לפונקציה המקומית deleteDraft
  return publishedItem;
};

const draftsApi = {
  fetchUserDrafts,
  deleteDraft,
  publishDraft,
};

export default draftsApi;
