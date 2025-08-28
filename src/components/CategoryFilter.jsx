import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCategories,
  selectLocationCategories,
  selectPostCategories,
  selectCategoriesLoading,
  selectCategoriesError
} from '../features/categories/categoriesSlice';

const CategoryFilter = ({ selectedCategory, onCategoryChange, type = 'location' }) => {
  const dispatch = useDispatch();
  const scrollRef = useRef(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // בחירת הסלקטור הנכון בהתאם ל-type שמועבר לרכיב
  const categoriesSelector = type === 'location' ? selectLocationCategories : selectPostCategories;
  const categories = useSelector(categoriesSelector);
  const loading = useSelector(selectCategoriesLoading);
  const error = useSelector(selectCategoriesError);

  // פונקציה לבדיקה אם בוצעה גלילה
  const handleScroll = () => {
    if (scrollRef.current) {
      setIsScrolled(scrollRef.current.scrollLeft > 0);
    }
  };

  useEffect(() => {
    // שלוף קטגוריות רק אם הן לא נטענו עדיין
    if (categories.length === 0) {
      dispatch(fetchCategories(type));
    }
  }, [dispatch, type, categories.length]); // ✅ הוספת categories.length כמחלקה

  useEffect(() => {
    // הוספת האזנה לאירוע גלילה
    const scrollContainer = scrollRef.current;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
      handleScroll(); // בדיקה ראשונית במקרה של טעינה עם גלילה
    }
    return () => {
      if (scrollContainer) {
        scrollContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [categories]);

  if (loading === 'pending' && categories.length === 0) {
    return (
      <div className="w-full mb-4 text-center text-gray-600">
        טוען קטגוריות...
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full mb-4 text-center text-red-600">
        שגיאה בטעינת הקטגוריות: {error}
      </div>
    );
  }

  return (
    <div className="w-full mb-6 relative">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto gap-3 pb-2 scrollbar-hide"
      >
        {/* כפתור "הכל" */}
        <button
          onClick={() => onCategoryChange({ target: { value: '' } })}
          className={`flex-shrink-0 px-4 py-2 text-sm rounded-full font-medium transition-colors duration-200 whitespace-nowrap
            ${selectedCategory === ''
              ? 'bg-[#8B4513] text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
            }`}
        >
          הכל
        </button>
        {/* כפתורי קטגוריות */}
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onCategoryChange({ target: { value: category.id } })}
            className={`flex-shrink-0 px-4 py-2 text-sm rounded-full font-medium transition-colors duration-200 whitespace-nowrap
              ${selectedCategory === category.id
                ? 'bg-[#8B4513] text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
              }`}
          >
            {category.name}
          </button>
        ))}
      </div>
      {/* הוספת מעבר צבע (גרדיאנט) בקצה הימני כרמז לגלילה */}
      <div className="absolute top-0 right-0 w-16 h-full bg-gradient-to-l from-white to-transparent pointer-events-none"></div>

      {/* הוספת מעבר צבע (גרדיאנט) בקצה השמאלי, שיוצג רק לאחר גלילה */}
      {isScrolled && (
        <div className="absolute top-0 left-0 w-16 h-full bg-gradient-to-r from-white to-transparent pointer-events-none"></div>
      )}
    </div>
  );
};

export default CategoryFilter;
