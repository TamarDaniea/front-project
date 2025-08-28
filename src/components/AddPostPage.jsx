import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../layouts/AuthLayout';
import { FaPlusCircle, FaSave, FaTimesCircle, FaUpload } from 'react-icons/fa';
import { useSelector, useDispatch } from 'react-redux';
import {
  fetchCategories,
  selectPostCategories,
  selectCategoriesLoading,
  selectCategoriesError
} from '../features/categories/categoriesSlice';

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

const AddPostPage = () => {
  const { userId } = useContext(AuthContext);
  const navigate = useNavigate();
  const { draftId: paramId } = useParams();
  const dispatch = useDispatch();

  // ✅ אחזור קטגוריות מ-Redux - משתמש בסלקטור הנכון
  const categories = useSelector(selectPostCategories);
  const categoriesLoading = useSelector(selectCategoriesLoading);
  const categoriesError = useSelector(selectCategoriesError);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [locationId, setLocationId] = useState(''); 
  const [images, setImages] = useState([]); 
  const [existingImages, setExistingImages] = useState([]); 

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [alertDialog, setAlertDialog] = useState(null);

  const [draftId, setDraftId] = useState(null); 
  const [isEditingExistingPost, setIsEditingExistingPost] = useState(false); 

  // ✅ טעינת קטגוריות כאשר הקומפוננטה נטענת
  useEffect(() => {
    dispatch(fetchCategories('posts')); 
  }, [dispatch]);

  // ✅ טען נתוני פוסט או טיוטה אם יש ID ב-URL
  useEffect(() => {
    const loadPostOrDraft = async () => {
      console.log("AddPostPage useEffect triggered. paramId:", paramId); 

      if (paramId) { 
        setLoading(true);
        setError(null);
        setDraftId(null); 
        setIsEditingExistingPost(false); 

        try {
          const postResponse = await axios.get(`http://localhost:3001/api/posts/${paramId}`);
          const postData = postResponse.data;
          console.log("Loaded existing post data:", postData); 
          
          setTitle(postData.title || '');
          setContent(postData.content || '');
          setCategory(postData.category_id || '');
          setLocationId(postData.location_id || '');
          setExistingImages(postData.images || []);
          setImages([]); 
          setIsEditingExistingPost(true); 
          setLoading(false);

        } catch (postErr) {
          console.warn('Post not found, trying to load as draft:', postErr);
          try {
            const draftResponse = await axios.get(`http://localhost:3001/api/drafts/${paramId}`);
            console.log("Raw draft response data:", draftResponse.data); 
            const draftData = draftResponse.data.data; 
            console.log("Extracted draftData for form:", draftData); 
            
            setDraftId(paramId); 
            setTitle(draftData.title || '');
            setContent(draftData.content || '');
            setCategory(draftData.category_id || '');
            setLocationId(draftData.location_id || '');
            setExistingImages(draftData.images || []);
            setImages([]); 
            setLoading(false);

          } catch (draftErr) {
            console.error('Failed to load post or draft:', draftErr);
            setAlertDialog({ type: 'error', message: 'Failed to load the post/draft for editing.' });
            setLoading(false);
          }
        }
      } else {
        setTitle('');
        setContent('');
        setCategory('');
        setLocationId('');
        setImages([]);
        setExistingImages([]);
        setDraftId(null);
        setIsEditingExistingPost(false);
        setLoading(false);
      }
    };
    loadPostOrDraft();
  }, [paramId]); 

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
    if (!title.trim()) {
      setError('The post title is a required field.');
      return false;
    }
    if (!content.trim()) {
      setError('The post content is a required field.');
      return false;
    }
    if (!category) {
      setError('A category must be selected.');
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
      setAlertDialog({ type: 'error', message: 'You must be logged in to add a post.' });
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content);
    formData.append('user_id', userId);
    formData.append('category_id', category);
    if (locationId) formData.append('location_id', locationId);
    
    if (existingImages.length > 0) {
      formData.append('existing_images', JSON.stringify(existingImages));
    }

    images.forEach((image) => {
      formData.append('images', image);
    });

    try {
      if (isDraft) {
        let finalImagesForDraft = [...existingImages]; 
        if (images.length > 0) {
            const imageUploadFormData = new FormData();
            images.forEach(image => {
                imageUploadFormData.append('images', image);
            });
            try {
                const uploadRes = await axios.post('http://localhost:3001/api/upload-temp-images', imageUploadFormData, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
                const uploadedFilenames = uploadRes.data.filenames; 
                finalImagesForDraft = [...finalImagesForDraft, ...uploadedFilenames];
                setImages([]); 
                setExistingImages(finalImagesForDraft); 
            } catch (uploadErr) {
                console.error('Failed to upload new images for draft:', uploadErr);
                setLoading(false);
                return; 
            }
        }
        const draftPayload = {
          draftId: draftId || paramId, 
          type: 'post',
          data: {
            title, content, user_id: userId, category_id: category, location_id: locationId,
            images: finalImagesForDraft 
          }
        };
        const res = await axios.post('http://localhost:3001/api/drafts', draftPayload);
        setDraftId(res.data.id); 
      } else if (isEditingExistingPost) {
        const res = await axios.put(`http://localhost:3001/api/posts/${paramId}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setSuccessMessage('The post has been successfully updated!');
        navigate('/my-posts');
      } else {
        const res = await axios.post('http://localhost:3001/api/posts', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setSuccessMessage('The post has been successfully added!');
        setAlertDialog({ type: 'success', message: 'The post has been successfully added!' });
        if (draftId) {
          await axios.delete(`http://localhost:3001/api/drafts/${draftId}`);
          console.log('Draft deleted after publishing.');
        }
        navigate('/my-posts'); 
      }
    } catch (err) {
      console.error('Error submitting form:', err);
      const errorMessage = err.response?.data?.error || `Error saving post: ${err.message || ''}`;
      setAlertDialog({ type: 'error', message: errorMessage });
    } finally {
      setLoading(false);
      setTimeout(() => setAlertDialog(null), 3000);
    }
  };

  if (loading || categoriesLoading === 'pending') {
    return (
      <div className="text-center w-full py-16">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">Loading...</h2>
        <p className="text-gray-600 mb-6">Please wait...</p>
      </div>
    );
  }

  if (categoriesError) {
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
        {isEditingExistingPost ? 'Edit Post' : (draftId ? 'Edit Draft (Post)' : 'Add New Post')}
      </h2>

      <form onSubmit={(e) => handleSubmit(e, false)} className="bg-white p-6 shadow-md rounded-lg border border-gray-200">
        {error && <p className="text-red-500 mb-4">{error}</p>}
        {successMessage && <p className="text-green-500 mb-4">{successMessage}</p>}

        <div className="mb-4">
          <label htmlFor="title" className="block text-gray-700 text-sm font-bold mb-2">
          Post title: <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="content" className="block text-gray-700 text-sm font-bold mb-2">
            Post content: <span className="text-red-500">*</span>
          </label>
          <textarea
            id="content"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows="6"
            required
          ></textarea>
        </div>

        <div className="mb-4">
          <label htmlFor="category" className="block text-gray-700 text-sm font-bold mb-2">
              category: <span className="text-red-500">*</span>
          </label>
          <select
            id="category"
            className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label htmlFor="locationId" className="block text-gray-700 text-sm font-bold mb-2">
            Add location keyword (ID):
          </label>
          <input
            type="text"
            id="locationId"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline focus:ring-2 focus:ring-golden-brown-light"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            placeholder="Enter the ID of an existing location"
          />
        </div>

        {existingImages.length > 0 && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Existing images:
            </label>
            <div className="flex flex-wrap gap-2">
              {existingImages.map((imageName, index) => (
                <div key={imageName || index} className="relative w-24 h-24 border rounded overflow-hidden">
                  <img
                    src={`http://localhost:3001/uploads/${imageName}`} 
                    alt={`Existing image ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index, true)}
                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                    aria-label="Remove existing image"
                  >
                    <FaTimesCircle />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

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
                  aria-label="Remove selected image"
                >
                  <FaTimesCircle />
                </button>
              </div>
            ))}
          </div>
        </div>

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
            <FaPlusCircle /> {isEditingExistingPost ? 'Update Post' : (draftId ? 'Publish Draft' : 'Add Post')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddPostPage;
