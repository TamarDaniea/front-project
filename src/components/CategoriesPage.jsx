import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  selectLocationCategories, // ייבוא סלקטורים חדשים
  selectPostCategories, // ייבוא סלקטורים חדשים
  selectCategoriesLoading,
  selectCategoriesError,
  clearCategoryStatus
} from '../features/categories/categoriesSlice'; // ודא ששם הקובץ נכון

const CategoriesPage = () => {
  const dispatch = useDispatch();
  
  // שימוש בסלקטורים הנכונים
  const locationCategories = useSelector(selectLocationCategories);
  const postCategories = useSelector(selectPostCategories);
  const loading = useSelector(selectCategoriesLoading);
  const error = useSelector(selectCategoriesError);

  useEffect(() => {
    // שליפת קטגוריות הפוסטים עם טייפ 'post'
    dispatch(fetchCategories('post'));
    // שליפת קטגוריות המיקום עם טייפ 'location'
    dispatch(fetchCategories('location'));
  }, [dispatch]);

  // לוגיקה נוספת לעיבוד הנתונים והצגתם...
  
  return (
    <div>
      {/* הצגת קטגוריות המיקום */}
      <h2>Location Categories</h2>
      {loading === 'pending' && <p>Loading location categories...</p>}
      {error && <p>Error: {error}</p>}
      <ul>
        {locationCategories.map(category => (
          <li key={category.id}>{category.name}</li>
        ))}
      </ul>

      {/* הצגת קטגוריות הפוסטים */}
      <h2>Post Categories</h2>
      {loading === 'pending' && <p>Loading post categories...</p>}
      {error && <p>Error: {error}</p>}
      <ul>
        {postCategories.map(category => (
          <li key={category.id}>{category.name}</li>
        ))}
      </ul>
    </div>
  );
};

export default CategoriesPage;
