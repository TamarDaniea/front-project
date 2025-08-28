import axios from 'axios';

const BASE_URL = 'http://localhost:3001/api';

/**
 * שולח בקשה לשרת כדי לעדכן את ספירת הצפיות של פריט.
 * @param {Object} params - פרמטרים.
 * @param {string} params.itemType - סוג הפריט ('post', 'location').
 * @param {string} params.itemId - ה-ID של הפריט.
 * @returns {Promise<number>} - מספר הצפיות המעודכן.
 */
export const updateViewCount = async ({ itemType, itemId }) => {
  const response = await axios.post(`${BASE_URL}/${itemType}s/${itemId}/view`);
  return response.data.views;
};

const viewsApi = {
  updateViewCount,
};

export default viewsApi;