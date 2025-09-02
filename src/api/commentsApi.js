import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api/comments';

/**
 * מאחזר תגובות לפוסט ספציפי או למיקום ספציפי, בהתאם לסוג ו-ID הפריט.
 * שימו לב שהפונקציה הישנה `fetchCommentsForPost` אוחדה לכאן.
 * @param {string} item_id - ה-ID של הפריט (פוסט, מיקום וכו').
 * @param {string} item_type - סוג הפריט ('post', 'location').
 * @returns {Promise<Array<Object>>} - מערך של אובייקטי תגובות.
 */
export const fetchCommentsByItem = async ({ item_id, item_type }) => {
  const response = await axios.get(`${BASE_URL}/${item_type}/${item_id}`);
  return response.data;
};

/**
 * מוסיף תגובה חדשה.
 * @param {Object} commentData - נתוני התגובה.
 * @param {string} commentData.item_id - ה-ID של הפריט.
 * @param {string} commentData.item_type - סוג הפריט ('post', 'location').
 * @param {string} commentData.content - תוכן התגובה.
 * @param {string} commentData.user_id - ה-ID של המשתמש.
 * @param {string|null} [commentData.parent_id=null] - ה-ID של תגובת האב.
 * @returns {Promise<Object>} - אובייקט התגובה שנוצרה.
 */
export const addComment = async (commentData) => {
  const response = await axios.post(BASE_URL, commentData);
  return response.data;
};

/**
 * מוחק תגובה קיימת.
 * @param {string} id - ה-ID של התגובה למחיקה.
 * @returns {Promise<Object>} - תגובת השרת (בדרך כלל הודעת הצלחה).
 */
export const deleteComment = async (id) => {
  const response = await axios.delete(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * עורך תגובה קיימת.
 * @param {string} id - ה-ID של התגובה לעריכה.
 * @param {string} content - התוכן החדש של התגובה.
 * @returns {Promise<Object>} - תגובת השרת (בדרך כלל הודעת הצלחה).
 */
export const editComment = async (id, content) => {
  const response = await axios.put(`${BASE_URL}/${id}`, { content });
  return response.data;
};

const commentsApi = {
  fetchCommentsByItem,
  addComment,
  deleteComment,
  editComment,
};

export default commentsApi;