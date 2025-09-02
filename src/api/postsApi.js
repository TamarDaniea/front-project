import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api/posts';

/**
 * מוחק פוסט ספציפי מהשרת.
 * @param {string} postId - ה-ID של הפוסט למחיקה.
 * @returns {Promise<string>} - ה-ID של הפוסט שנמחק.
 */
export const deletePost = async (postId) => {
  await axios.delete(`${BASE_URL}/${postId}`);
  return postId;
};

/**
 * יוצר פוסט חדש בשרת.
 * @param {Object} postData - נתוני הפוסט החדש, כולל קבצי תמונה.
 * @returns {Promise<Object>} - אובייקט הפוסט שנוצר.
 */
export const addPost = async (postData) => {
  const formData = new FormData();
  formData.append('title', postData.title);
  formData.append('content', postData.content || '');
  formData.append('user_id', postData.user_id);
  formData.append('category_id', postData.category_id);
  formData.append('created_at', new Date().toISOString());

  if (postData.location_id) {
    formData.append('location_id', postData.location_id);
  }

  if (postData.images) {
    Array.from(postData.images).forEach(img => {
      formData.append('images', img);
    });
  }

  const response = await axios.post(BASE_URL, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return response.data;
};

/**
 * מאחזר פוסטים עם פגינציה וסינון אופציונלי לפי מזהה משתמש או קטגוריה.
 * @param {Object} params - פרמטרים לבקשה.
 * @param {number} [params.page=1] - מספר העמוד.
 * @param {number} [params.limit=6] - מספר הפוסטים לעמוד.
 * @param {string} [params.userId] - מזהה המשתמש לסינון.
 * @param {string} [params.category_id] - מזהה הקטגוריה לסינון.
 * @returns {Promise<Object>} - אובייקט המכיל את הפוסטים, מספר העמוד, והאם יש עוד פוסטים.
 */
export const fetchPosts = async ({ page = 1, limit = 6, userId, category_id }) => {
  let url = `${BASE_URL}?page=${page}&limit=${limit}`;

  if (userId) {
    url += `&userId=${userId}`;
  }
  if (category_id) {
    url += `&category_id=${category_id}`;
  }

  const response = await axios.get(url);
  return {
    items: response.data.items,
    page,
    hasMore: response.data.hasMore,
  };
};

/**
 * מאחזר פוסט בודד לפי ה-ID שלו.
 * @param {string} postId - ה-ID של הפוסט לאחזור.
 * @returns {Promise<Object>} - אובייקט הפוסט.
 */
export const fetchPostById = async (postId) => {
  const response = await axios.get(`${BASE_URL}/${postId}`);
  return response.data;
};

/**
 * מאחזר פוסטים של משתמש ספציפי עם פגינציה.
 * @param {Object} params - פרמטרים לבקשה.
 * @param {string} params.userId - ה-ID של המשתמש שאת הפוסטים שלו יש לאחזר.
 * @param {number} [params.page=1] - מספר העמוד.
 * @param {number} [params.limit=6] - מספר הפוסטים לעמוד.
 * @returns {Promise<Object>} - אובייקט המכיל את הפוסטים, מספר העמוד, והאם יש עוד פוסטים.
 */
export const fetchUserPostsPaginated = async ({ userId, page = 1, limit = 6 }) => {
  // הפונקציה פונה לנתיב המאוחד עם פרמטרים של שאילתה
  const url = `${BASE_URL}?userId=${userId}&page=${page}&limit=${limit}`;
  
  const response = await axios.get(url);
  
  return { 
    items: response.data.items, 
    page, 
    hasMore: response.data.hasMore 
  };
};


const postsApi = {
  deletePost,
  addPost,
  fetchPosts,
  fetchPostById,
  fetchUserPostsPaginated, 
};

export default postsApi;
