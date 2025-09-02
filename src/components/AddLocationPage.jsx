import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../layouts/AuthLayout';
import { FaPlusCircle, FaSave, FaTimesCircle, FaUpload } from 'react-icons/fa'; // ייבוא אייקונים
import { v4 as uuidv4 } from 'uuid'; // לייצר ID ייחודי לתמונות זמניות
import { useSelector, useDispatch } from 'react-redux'; // ✅ ייבוא Redux hooks
import { fetchUserLocationsPaginated } from '../features/myLocations/myLocationsSlice'; // שינוי: ייבוא מדויק של הסלייס
import {
  fetchCategories,
  selectLocationCategories,
  selectCategoriesLoading,
  selectCategoriesError
} from '../features/categories/categoriesSlice'; // ✅ שינוי: הסרת selectAllCategories

// קומפוננטת CustomAlertDialog (כמו ב-PlaceDetail)
const CustomAlertDialog = ({ message, type, onConfirm, onCancel, showCancel = false }) => {
  if (!message) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-6 shadow-lg border border-gray-200 w-80 text-center rounded-md">
        <p className={`text-lg font-semibold mb-4 ${type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
          {message}
        </p>
        <div className="flex justify-center space-x-4">
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded-md ${type === 'error' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
          >
            OK
          </button>
          {showCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-gray-300 text-gray-800 hover:bg-gray-400 rounded-md"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const AddLocationPage = () => {
  const { userId, currentUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const { draftId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const itemTypeParam = searchParams.get('type');

  const dispatch = useDispatch(); // ✅ אתחול useDispatch

  // ✅ אחזור קטגוריות מ-Redux (כבר מכיל את כל קטגוריות המיקום, כולל 'אחר')
  const categories = useSelector(selectLocationCategories);
  const categoriesLoading = useSelector(selectCategoriesLoading);
  const categoriesError = useSelector(selectCategoriesError);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState('');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [restaurantType, setRestaurantType] = useState('');
  const [kosherAuthority, setKosherAuthority] = useState('');
  const [kosherAuthorityOther, setKosherAuthorityOther] = useState('');
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [alertDialog, setAlertDialog] = useState(null);

  const [draftId, setDraftId] = useState(null);
  const [isEditingExistingLocation, setIsEditingExistingLocation] = useState(false);

  // ✅ טעינת קטגוריות כאשר הקומפוננטה נטענת
  useEffect(() => {
    dispatch(fetchCategories('location')); // טען קטגוריות מסוג 'location'
  }, [dispatch]);

  useEffect(() => {
    const loadLocationOrDraft = async () => {
      console.log("AddLocationPage useEffect triggered. paramId:", paramId, "itemTypeParam:", itemTypeParam);

      if (paramId) {
        setLoading(true);
        setError(null);
        setDraftId(null);

        let dataLoaded = false;

        if (itemTypeParam === 'location') {
          try {
            //החזרת מיקום בודד לפי id
            const locationResponse = await axios.get(`http://localhost:3000/api/locations/${paramId}`);
            const locationData = locationResponse.data;
            console.log("AddLocationPage: Loaded existing location data (via type hint):", locationData);

            setName(locationData.name || '');
            setDescription(locationData.description || '');
            setCity(locationData.city || '');
            setArea(locationData.area || '');
            setCountry(locationData.country || '');
            setCategory(locationData.category_id || '');
            setCustomCategoryName(locationData.customCategoryName || '');
            setRestaurantType(locationData.restaurantType || '');
            setKosherAuthority(locationData.kosherAuthority || '');
            setKosherAuthorityOther(locationData.kosherAuthorityOther || '');
            setExistingImages(locationData.images || []);
            setImages([]);
            setIsEditingExistingLocation(true);
            dataLoaded = true;
          } catch (err) {
            console.error('AddLocationPage: Failed to load existing location with type hint:', err);
            setAlertDialog({ type: 'error', message: 'נכשל בטעינת המיקום לעריכה.' });
          }
        } else if (itemTypeParam === 'draft') {
          try {
            const draftResponse = await axios.get(`http://localhost:3000/api/drafts/${paramId}`);
            const draftData = draftResponse.data.data;
            console.log("AddLocationPage: Loaded draft data (via type hint):", draftData);

            setDraftId(paramId);
            setName(draftData.name || '');
            setDescription(draftData.description || '');
            setCity(draftData.city || '');
            setArea(draftData.area || '');
            setCountry(draftData.country || '');
            setCategory(draftData.category_id || '');
            setCustomCategoryName(draftData.customCategoryName || '');
            setRestaurantType(draftData.restaurantType || '');
            setKosherAuthority(draftData.kosherAuthority || '');
            setKosherAuthorityOther(draftData.kosherAuthorityOther || '');
            setExistingImages(draftData.images || []);
            setImages([]);
            setIsEditingExistingLocation(false);
            dataLoaded = true;
          } catch (err) {
            console.error('AddLocationPage: Failed to load draft with type hint:', err);
            setAlertDialog({ type: 'error', message: 'נכשל בטעינת הטיוטה לעריכה.' });
          }
        }

        if (!dataLoaded) {
          console.log("AddLocationPage: No specific type hint or previous load failed, attempting both location and draft as fallback.");
          try {
            const locationResponse = await axios.get(`http://localhost:3000/api/locations/${paramId}`);
            const locationData = locationResponse.data;
            console.log("AddLocationPage: Loaded existing location data (fallback):", locationData);

            setName(locationData.name || '');
            setDescription(locationData.description || '');
            setCity(locationData.city || '');
            setArea(locationData.area || '');
            setCountry(locationData.country || '');
            setCategory(locationData.category_id || '');
            setCustomCategoryName(locationData.customCategoryName || '');
            setRestaurantType(locationData.restaurantType || '');
            setKosherAuthority(locationData.kosherAuthority || '');
            setKosherAuthorityOther(locationData.kosherAuthorityOther || '');
            setExistingImages(locationData.images || []);
            setImages([]);
            setIsEditingExistingLocation(true);
            dataLoaded = true;
          } catch (locationErr) {
            console.warn('AddLocationPage: Location not found (fallback), trying to load as draft:', locationErr);
            try {
              const draftResponse = await axios.get(`http://localhost:3000/api/drafts/${paramId}`);
              const draftData = draftResponse.data.data;
              console.log("AddLocationPage: Loaded draft data (fallback):", draftData);

              setDraftId(paramId);
              setName(draftData.name || '');
              setDescription(draftData.description || '');
              setCity(draftData.city || '');
              setArea(draftData.area || '');
              setCountry(draftData.country || '');
              setCategory(draftData.category_id || '');
              setCustomCategoryName(draftData.customCategoryName || '');
              setRestaurantType(draftData.restaurantType || '');
              setKosherAuthority(draftData.kosherAuthority || '');
              setKosherAuthorityOther(draftData.kosherAuthorityOther || '');
              setExistingImages(draftData.images || []);
              setImages([]);
              setIsEditingExistingLocation(false);
              dataLoaded = true;
            } catch (draftErr) {
              console.error('AddLocationPage: Failed to load location or draft (final fallback failure):', draftErr);
              setAlertDialog({ type: 'error', message: 'Failed to load location/draft for editing.' });
            }
          }
        }
        setLoading(false);
      } else {
        setName('');
        setDescription('');
        setCity('');
        setArea('');
        setCountry('');
        setCategory('');
        setCustomCategoryName('');
        setRestaurantType('');
        setKosherAuthority('');
        setKosherAuthorityOther('');
        setImages([]);
        setExistingImages([]);
        setDraftId(null);
        setIsEditingExistingLocation(false);
        setLoading(false);
      }
    };
    loadLocationOrDraft();
  }, [paramId, itemTypeParam]);

  // הגדרות אלו צריכות להופיע רק פעם אחת בתוך הקומפוננטה
  const restaurantTypes = [
    { id: 'meat', name: 'meat' },
    { id: 'dairy', name: 'dairy' },
    { id: 'parve', name: 'parve' },
  ];

  const kosherAuthorities = [
    { id: 'rabbinate', name: 'rabbinate' },
    { id: 'mehadrin', name: 'mehadrin' },
    { id: 'badatz', name: 'badatz' },
    { id: 'other', name: 'other' },
  ];

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages((prevImages) => [...prevImages, ...files]);
  };

  const handleRemoveImage = (indexToRemove, isExisting = false) => {
    if (isExisting) {
      setExistingImages((prev) => prev.filter((_, index) => index !== indexToRemove));
    } else {
      setImages((prev) => prev.filter((_, index) => index !== indexToRemove));
    }
  };

  const validateForm = () => {
    if (!name.trim()) {
      setError('The place name is a required field.');
      return false;
    }
    if (!category) {
      setError('A category must be selected.');
      return false;
    }
    // ✅ שינוי: שימוש בקטגוריות שנשלפו מרידקס במקום ב-selectAllCategories
    const otherCategory = categories.find(cat => cat.name.toLowerCase() === 'other');
    if (otherCategory && category === otherCategory.id && !customCategoryName.trim()) {
      setError('A custom category name must be provided.');
      return false;
    }
    if (restaurantType && !kosherAuthority) {
      setError('A kosher authority must be selected if a restaurant type is chosen.');
      return false;
    }
    if (kosherAuthority === 'other' && !kosherAuthorityOther.trim()) {
      setError('Please specify the other kosher authority.');
      return false;
    }
    setError(null);
    return true;
  };

  const handleSubmit = async (e, isDraft = false) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    if (!isDraft && !validateForm()) {
      setLoading(false);
      return;
    }

    if (!userId) {
      setAlertDialog({ type: 'error', message: 'User not logged in. Please log in to add a place.' });
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('city', city);
    formData.append('area', area);
    formData.append('country', country);
    formData.append('category_id', category);

    if (customCategoryName) formData.append('customCategoryName', customCategoryName);
    if (restaurantType) formData.append('restaurantType', restaurantType);
    if (kosherAuthority) formData.append('kosherAuthority', kosherAuthority);
    if (kosherAuthorityOther) formData.append('kosherAuthorityOther', kosherAuthorityOther);

    // הוסף תמונות קיימות (שמות קבצים)
    if (existingImages.length > 0) {
      formData.append('existing_images', JSON.stringify(existingImages));
    }

    // הוסף קבצי תמונה חדשים
    images.forEach((image) => {
      formData.append('images', image);
    });

    try {
      if (isDraft) {
        let finalImagesForDraft = [...existingImages];

        // 1. Upload new images if any are selected
        if (images.length > 0) {
          const imageUploadFormData = new FormData();
          images.forEach(image => {
            imageUploadFormData.append('images', image);
          });
          try {
            const uploadRes = await axios.post('http://localhost:3000/api/upload-temp-images', imageUploadFormData, {
              headers: {
                'Content-Type': 'multipart/form-data',
              },
            });
            const uploadedFilenames = uploadRes.data.filenames;
            finalImagesForDraft = [...finalImagesForDraft, ...uploadedFilenames];
            setImages([]);
            setExistingImages(finalImagesForDraft);
          } catch (uploadErr) {
            console.error('AddLocationPage: Failed to upload new images for draft:', uploadErr);
            setAlertDialog({ type: 'error', message: 'Failed to upload images to draft.' });
            setLoading(false);
            return;
          }
        }

        const draftPayload = {
          draftId: draftId || paramId,
          type: 'location',
          data: {
            name, description, city, area, country, category_id: category, user_id: userId,
            customCategoryName, restaurantType, kosherAuthority, kosherAuthorityOther,
            images: finalImagesForDraft
          }
        };
        const res = await axios.post('http://localhost:3000/api/drafts', draftPayload);
        setDraftId(res.data.id);
        setAlertDialog({ type: 'success', message: 'Draft saved successfully!' });
      } else if (isEditingExistingLocation) {
        formData.append('user_id', userId);
        if (currentUser && currentUser.role) {
          formData.append('role', currentUser.role);
        }

        console.log("AddLocationPage: Attempting PUT request to update location.");
        console.log("AddLocationPage: paramId (location ID to update):", paramId);
        console.log("AddLocationPage: userId (from AuthContext, sending in formData):", userId);
        console.log("AddLocationPage: currentUser.role (sending in formData):", currentUser?.role);
        console.log("AddLocationPage: isEditingExistingLocation state:", isEditingExistingLocation);
        console.log("AddLocationPage: FormData content (manual inspection might be needed for files):");
        for (let pair of formData.entries()) {
          console.log(pair[0] + ', ' + pair[1]);
        }

        const res = await axios.put(`http://localhost:3000/api/locations/${paramId}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setSuccessMessage('The place has been successfully updated!');
        // setAlertDialog({ type: 'success', message: 'המקום עודכן בהצלחה!' });
        // Refresh my locations after update
        dispatch(fetchUserLocationsPaginated({ userId, page: 1, limit: 6 }));
        navigate('/my-locations');
      } else {
        formData.append('user_id', userId);
        const res = await axios.post('http://localhost:3000/api/locations', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setSuccessMessage('The place was successfully added!');
        // setAlertDialog({ type: 'success', message: 'המקום נוסף בהצלחה!' });
        if (draftId) {
          await axios.delete(`http://localhost:3000/api/drafts/${draftId}`);
          console.log('Draft deleted after publishing.');
        }
        // Refresh my locations after add
        dispatch(fetchUserLocationsPaginated({ userId, page: 1, limit: 6 }));
        navigate('/my-locations');
      }
    } catch (err) {
      console.error('AddLocationPage: Error submitting form:', err);
      const errorMessage = err.response?.data?.error || `Error saving place: ${err.message || ''}`;
      // setAlertDialog({ type: 'error', message: errorMessage });
    } finally {
      setLoading(false);
      setTimeout(() => setAlertDialog(null), 3000);
    }
  };

  if (loading || categoriesLoading === 'pending') { // ✅ הוספת מצב טעינה לקטגוריות
    return (
      <div className="text-center w-full py-16">
        <h2 className="text-2xl font-bold mb-4 text-dark-gray-text">Loading...</h2>
        <p className="text-gray-text mb-6">Please wait...</p>
      </div>
    );
  }

  if (categoriesError) { // ✅ טיפול בשגיאת טעינת קטגוריות
    return (
      <div className="text-center w-full py-16">
        <h2 className="text-2xl font-bold mb-4 text-red-600">Error loading categories</h2>
        <p className="text-red-500 mb-6">{categoriesError}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4 font-inter pt-16">
      <CustomAlertDialog
        message={alertDialog?.message}
        type={alertDialog?.type}
        onConfirm={() => setAlertDialog(null)}
        showCancel={false}
      />

      <h2 className="text-3xl font-bold mb-6 text-gray-800 border-b pb-4">
        {isEditingExistingLocation ? 'Edit Location' : (draftId ? 'Edit Draft (Location)' : 'Add New Location')}
      </h2>

      <form onSubmit={(e) => handleSubmit(e, false)} className="bg-white p-6 shadow-md rounded-lg border border-gray-200">
        {error && <p className="text-red-500 mb-4">{error}</p>}
        {successMessage && <p className="text-green-500 mb-4">{successMessage}</p>}

        {/* שם המקום */}
        <div className="mb-4">
          <label htmlFor="name" className="block text-gray-700 text-sm font-bold mb-2">
            Place name: <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        {/* תיאור */}
        <div className="mb-4">
          <label htmlFor="description" className="block text-gray-700 text-sm font-bold mb-2">
            Description:
          </label>
          <textarea
            id="description"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="4"
          ></textarea>
        </div>

        {/* קטגוריה */}
        <div className="mb-4">
          <label htmlFor="category" className="block text-gray-700 text-sm font-bold mb-2">
            Category: <span className="text-red-500">*</span>
          </label>
          <select
            id="category"
            className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select Category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {/* ✅ שינוי: בדיקה מול מערך categories הקיים */}
          {categories.find(cat => cat.id === category && cat.name.toLowerCase() === 'other') && (
            <div className="mt-2">
              <label htmlFor="customCategoryName" className="block text-gray-700 text-sm font-bold mb-2">
                Custom Category Name: <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="customCategoryName"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
                value={customCategoryName}
                onChange={(e) => setCustomCategoryName(e.target.value)}
                placeholder="For example: 'Synagogue'"
                required
              />
            </div>
          )}
        </div>

        {/* סוג מסעדה (אם רלוונטי) */}
        <div className="mb-4">
          <label htmlFor="restaurantType" className="block text-gray-700 text-sm font-bold mb-2">
            Restaurant Type:
          </label>
          <select
            id="restaurantType"
            className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={restaurantType}
            onChange={(e) => setRestaurantType(e.target.value)}
          >
            <option value="">Select Type</option>
            {restaurantTypes.map((type) => (
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>
        </div>

        {/* כשרות (אם רלוונטי) */}
        {restaurantType && (
          <div className="mb-4">
            <label htmlFor="kosherAuthority" className="block text-gray-700 text-sm font-bold mb-2">
              Kashrut Authority: <span className="text-red-500">*</span>
            </label>
            <select
              id="kosherAuthority"
              className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
              value={kosherAuthority}
              onChange={(e) => setKosherAuthority(e.target.value)}
              required
            >
              <option value="">Select Kashrut Authority</option>
              {kosherAuthorities.map((auth) => (
                <option key={auth.id} value={auth.id}>{auth.name}</option>
              ))}
            </select>
            {kosherAuthority === 'other' && (
              <div className="mt-2">
                <label htmlFor="kosherAuthorityOther" className="block text-gray-700 text-sm font-bold mb-2">
                  Other Kashrut Authority: <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="kosherAuthorityOther"
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
                  value={kosherAuthorityOther}
                  onChange={(e) => setKosherAuthorityOther(e.target.value)}
                  required
                />
              </div>
            )}
          </div>
        )}

        {/* תמונות קיימות (לטיוטות) */}
        {existingImages.length > 0 && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Existing Images:
            </label>
            <div className="flex flex-wrap gap-2">
              {existingImages.map((imageName, index) => (
                <div key={imageName || index} className="relative w-24 h-24 border rounded overflow-hidden">
                  <img
                    src={`http://localhost:3000/uploads/${imageName}`}
                    alt={`Existing image ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index, true)}
                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                    aria-label="Remove Existing Image"
                  >
                    <FaTimesCircle />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* העלאת תמונות חדשות */}
        <div className="mb-6">
          <label htmlFor="images" className="block text-gray-700 text-sm font-bold mb-2">
            Upload Images:
          </label>
          <input
            type="file"
            id="images"
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-golden-brown-light file:text-golden-brown hover:file:bg-golden-brown-lighter"
            onChange={handleImageChange}
            multiple
            accept="image/*"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {images.map((image, index) => (
              <div key={image.name + index} className="relative w-24 h-24 border rounded overflow-hidden">
                <img
                  src={URL.createObjectURL(image)}
                  alt={`Selected image ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index, false)}
                  className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                  aria-label="Remove Image"
                >
                  <FaTimesCircle />
                </button>
              </div>
            ))}
          </div>
        </div>


        {/* כפתורי שמירה ופרסום */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            className="bg-gray-500 text-white font-bold py-2 px-4 rounded hover:bg-gray-600 focus:outline-none focus:shadow-outline flex items-center gap-2"
            disabled={loading}
          >
            <FaSave /> Save Draft
          </button>
          <button
            type="submit"
            className="bg-golden-brown text-white font-bold py-2 px-4 rounded hover:bg-golden-brown-dark focus:outline-none focus:shadow-outline flex items-center gap-2"
            disabled={loading}
          >
            <FaPlusCircle /> {isEditingExistingLocation ? 'Update Location' : (draftId ? 'Publish Draft' : 'Add Location')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddLocationPage;
