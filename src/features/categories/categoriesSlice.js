import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import categoriesApi from '../../api/categoriesApi'; // ייבוא שירות ה-API החדש לקטגוריות

// פעולה אסינכרונית לאחזור כל הקטגוריות
export const fetchCategories = createAsyncThunk(
  'categories/fetchCategories',
  async (type = '', { rejectWithValue }) => {
    try {
      const data = await categoriesApi.fetchCategories(type);
      return { type, data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch categories');
    }
  }
);

// פעולה אסינכרונית להוספת קטגוריה (דורש הרשאת אדמין)
export const addCategory = createAsyncThunk(
  'categories/addCategory',
  async ({ name, type, userId }, { rejectWithValue }) => {
    try {
      const data = await categoriesApi.addCategory({ name, type, userId });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to add category');
    }
  }
);

// פעולה אסינכרונית לעדכון קטגוריה (דורש הרשאת אדמין)
export const updateCategory = createAsyncThunk(
  'categories/updateCategory',
  async ({ id, name, type, userId }, { rejectWithValue }) => {
    try {
      const data = await categoriesApi.updateCategory({ id, name, type, userId });
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to update category');
    }
  }
);

// פעולה אסינכרונית למחיקת קטגוריה (דורש הרשאת אדמין)
export const deleteCategory = createAsyncThunk(
  'categories/deleteCategory',
  async ({ id, userId }, { rejectWithValue }) => {
    try {
      // שליחת userId כ-query parameter עבור בדיקת הרשאות בשרת
      const data = await categoriesApi.deleteCategory({ id, userId });
      return { id, data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to delete category');
    }
  }
);

const categorySlice = createSlice({
  name: 'categories',
  initialState: {
    locationCategories: [], // קטגוריות מסוג 'location'
    postCategories: [], // קטגוריות מסוג 'post'
    loading: 'idle', // שינוי ל-idle כדי להתאים לסטנדרט Redux Toolkit
    error: null,
    status: 'idle', // סטטוס כללי לפעולות (נוסף)
  },
  reducers: {
    // ניתן להוסיף reducers סינכרוניים אם צריך
    clearCategoryStatus: (state) => { // נוסף reducer לניקוי סטטוס
      state.status = 'idle';
      state.loading = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // טיפול ב-fetchCategories
      .addCase(fetchCategories.pending, (state) => {
        state.loading = 'pending'; // שינוי ל-pending
        state.error = null;
        state.status = 'loading'; // עדכון סטטוס כללי
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = 'succeeded'; // שינוי ל-succeeded
        state.status = 'succeeded'; // עדכון סטטוס כללי
        
        // ✅ עדכון הסטייט בהתאם לסוג הקטגוריה שנשלף
        const { type, data } = action.payload;
        if (type === 'location') {
          state.locationCategories = data;
        } else if (type === 'posts' || type === 'post') { // ✅ שינוי לבדיקת שני המקרים
          state.postCategories = data;
        }
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = 'failed'; // שינוי ל-failed
        state.status = 'failed'; // עדכון סטטוס כללי
        state.error = action.payload || 'Failed to fetch categories'; // שימוש ב-action.payload לשגיאה
      })

      // טיפול ב-addCategory (נוסף)
      .addCase(addCategory.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(addCategory.fulfilled, (state, action) => {
        state.status = 'succeeded';
        if (action.payload.type === 'location') {
          state.locationCategories.push(action.payload);
        } else if (action.payload.type === 'posts' || action.payload.type === 'post') { // ✅ שינוי לבדיקת שני המקרים
          state.postCategories.push(action.payload);
        }
      })
      .addCase(addCategory.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Failed to add category';
      })

      // טיפול ב-updateCategory (נוסף)
      .addCase(updateCategory.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const updatedCategory = action.payload;
        if (updatedCategory.type === 'location') {
          state.locationCategories = state.locationCategories.map(cat => 
            cat.id === updatedCategory.id ? updatedCategory : cat
          );
        } else if (updatedCategory.type === 'posts' || updatedCategory.type === 'post') { // ✅ שינוי לבדיקת שני המקרים
          state.postCategories = state.postCategories.map(cat => 
            cat.id === updatedCategory.id ? updatedCategory : cat
          );
        }
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Failed to update category';
      })

      // טיפול ב-deleteCategory (נוסף)
      .addCase(deleteCategory.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const deletedId = action.meta.arg.id;
        state.locationCategories = state.locationCategories.filter(cat => cat.id !== deletedId);
        state.postCategories = state.postCategories.filter(cat => cat.id !== deletedId);
      })
      .addCase(deleteCategory.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Failed to delete category';
      });
  },
});

export const { clearCategoryStatus } = categorySlice.actions; // ייצוא clearCategoryStatus

// סלקטורים (נוספו/עודכנו)
// הסלקטורים צריכים להיות פשוטים כדי למנוע בעיות memoization
export const selectLocationCategories = (state) => state.categories.locationCategories;
export const selectPostCategories = (state) => state.categories.postCategories;
export const selectCategoriesLoading = (state) => state.categories.loading;
export const selectCategoriesError = (state) => state.categories.error;

export default categorySlice.reducer;
