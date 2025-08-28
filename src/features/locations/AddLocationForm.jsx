import React, { useState, useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { FaMapMarkerAlt, FaFileImage, FaList } from 'react-icons/fa';
import { MdDescription, MdTitle } from 'react-icons/md';
import { useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { kosherAuthorities } from '../../app/kosherAuthorities';
import 'leaflet/dist/leaflet.css';
import LocationList from './LocationList';

// קומפוננטת עזר לשינוי תצוגת המפה
const ChangeMapView = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
};

// הגדרת אייקון קסטום עבור ה-Marker
const customIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

const AddLocationForm = ({ categories, onSubmit, user_id }) => {
  const {
    watch,
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
    reset,
  } = useForm({
    defaultValues: {
      name: '',
      location: '',
      description: '',
      category_id: '',
      images: [],
      lat: '',
      lng: '',
      restaurantType: '',
      kosherAuthority: '',
      city: '',
      area: '',
      country: '',
    },
  });

  const kosherAuthorityValue = watch('kosherAuthority');
  const showKosherAuthorityOther = kosherAuthorityValue === 'other';

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  // הגדרת מיקום ברירת מחדל למפה (תל אביב)
  const [mapPosition, setMapPosition] = useState([32.0853, 34.7818]);

  const [showRestaurantType, setShowRestaurantType] = useState(false);
  const [showKosherAuthority, setShowKosherAuthority] = useState(false);
  const [showCustomCategoryName, setShowCustomCategoryName] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const debounceTimeout = useRef(null);

  const locations = useSelector((state) => state.locations?.locations || []);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const newFiles = [...selectedFiles, ...files];
    setSelectedFiles(newFiles);
    setPreviewImages(newFiles.map((file) => URL.createObjectURL(file)));
    setValue('images', newFiles);
  };

  const handleRemoveImage = (indexToRemove) => {
    const newFiles = selectedFiles.filter((_, i) => i !== indexToRemove);
    setSelectedFiles(newFiles);
    setPreviewImages(newFiles.map((file) => URL.createObjectURL(file)));
    setValue('images', newFiles);
  };

  const handleLocationInput = (e) => {
    const value = e.target.value;
    setValue('location', value);

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    if (value.length < 3) {
      setSuggestions([]);
      return;
    }

    debounceTimeout.current = setTimeout(async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${value}&limit=5`, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'ShalomApp/1.0 (contact@yourdomain.com)'
          }
        });
        const data = await res.json();
        setSuggestions(data);
      } catch (err) {
        console.error('Error fetching location suggestions:', err);
        setSuggestions([]);
      }
    }, 500);
  };

  const handleLocationSelect = (place) => {
    setValue('location', place.display_name);
    setValue('lat', place.lat);
    setValue('lng', place.lon);
    const { city, area, country } = parseLocationString(place.display_name);
    setValue('city', city);
    setValue('area', area);
    setValue('country', country);

    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    if (!isNaN(lat) && !isNaN(lon)) {
      setMapPosition([lat, lon]);
    }
    setSuggestions([]);
  };

  const onCategoryChange = (selectedId) => {
    setValue('category_id', selectedId);
    const selectedCategory = categories.find((cat) => cat.id === selectedId);

    if (selectedCategory?.name === 'Kosher Restaurant') {
      setShowRestaurantType(true);
      setShowKosherAuthority(true);
      setShowCustomCategoryName(false);
      setCustomCategoryName('');
    } else if (selectedCategory?.name === 'Kosher Hotel') {
      setShowRestaurantType(false);
      setShowKosherAuthority(true);
      setShowCustomCategoryName(false);
      setCustomCategoryName('');
      setValue('restaurantType', '');
    } else if (selectedCategory?.name === 'Other') {
      setShowCustomCategoryName(true);
      setShowRestaurantType(false);
      setShowKosherAuthority(false);
      setCustomCategoryName('');
      setValue('restaurantType', '');
      setValue('kosherAuthority', '');
    } else {
      setShowRestaurantType(false);
      setShowKosherAuthority(false);
      setShowCustomCategoryName(false);
      setCustomCategoryName('');
      setValue('restaurantType', '');
      setValue('kosherAuthority', '');
    }
  };

  useEffect(() => {
    return () => {
      previewImages.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewImages]);

  const parseLocationString = (locationString) => {
    if (!locationString) return { city: '', area: '', country: '' };
    const parts = locationString.split(',').map((p) => p.trim());
    return { city: parts[0] || '', area: parts[1] || '', country: parts[parts.length - 1] || '' };
  };

  const submitForm = (data) => {
    // ... (הקוד הקיים שלך כאן)
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-gray-700 font-semibold">שם המקום:</label>
        <div className="relative">
          <MdTitle className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
          <input
            id="name"
            {...register('name', { required: 'שם המקום הוא שדה חובה' })}
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="הכנס שם למקום"
          />
        </div>
        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-2 relative">
        <label htmlFor="location" className="text-gray-700 font-semibold">כתובת (חיפוש עיר/מקום):</label>
        <div className="relative">
          <FaMapMarkerAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
          <input
            id="location"
            {...register('location', { required: 'מיקום הוא שדה חובה' })}
            onChange={handleLocationInput}
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="הכנס עיר או כתובת"
          />
        </div>
        {suggestions.length > 0 && (
          <ul className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-300 rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto">
            {suggestions.map((place) => (
              <li
                key={place.osm_id}
                className="p-3 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                onClick={() => handleLocationSelect(place)}
              >
                {place.display_name}
              </li>
            ))}
          </ul>
        )}
        {errors.location && <p className="text-red-500 text-sm mt-1">{errors.location.message}</p>}
      </div>

      <div className="w-full h-80 rounded-md overflow-hidden border border-gray-300">
        {mapPosition && (
          <MapContainer 
            center={mapPosition} 
            zoom={13} 
            scrollWheelZoom={false} 
            className="w-full h-full z-0"
          >
            <ChangeMapView center={mapPosition} />
           <TileLayer
  attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="http://openstreetmap.org">OpenStreetMap</a> contributors'
  url="https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png"
/>
            <Marker position={mapPosition} icon={customIcon}>
              <Popup>
                מיקום המקום.
              </Popup>
            </Marker>
          </MapContainer>
        )}
      </div>

      {/* שאר הקוד של הטופס נשאר ללא שינוי... */}
      <div className="flex flex-col gap-2">
        <label htmlFor="description" className="text-gray-700 font-semibold">תיאור:</label>
        <div className="relative">
          <MdDescription className="absolute left-3 top-3 text-gray-400 text-lg" />
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <textarea
                {...field}
                id="description"
                className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="תיאור המקום..."
                rows="4"
              />
            )}
          />
        </div>
        {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="category_id" className="text-gray-700 font-semibold">קטגוריה:</label>
        <div className="relative">
          <FaList className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
          <select
            id="category_id"
            {...register('category_id', { required: 'קטגוריה היא שדה חובה' })}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
          >
            <option value="">בחר קטגוריה</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
        {errors.category_id && <p className="text-red-500 text-sm mt-1">{errors.category_id.message}</p>}
      </div>

      {showRestaurantType && (
        <div className="flex flex-col gap-2">
          <label htmlFor="restaurantType" className="text-gray-700 font-semibold">סוג המקום:</label>
          <Controller
            name="restaurantType"
            control={control}
            rules={{ required: showRestaurantType ? 'יש לבחור סוג מקום' : false }}
            render={({ field }) => (
              <select {...field} className="w-full pl-4 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">בחר סוג מסעדה</option>
                <option value="Dairy">חלבי</option>
                <option value="Meat">בשרי</option>
                <option value="Both">גם וגם</option>
              </select>
            )}
          />
          {errors.restaurantType && <p className="text-red-500 text-sm mt-1">{errors.restaurantType.message}</p>}
        </div>
      )}

      {showKosherAuthority && (
        <div className="flex flex-col gap-2">
          <label htmlFor="kosherAuthority" className="text-gray-700 font-semibold">הכשר:</label>
          <Controller
            name="kosherAuthority"
            control={control}
            rules={{ required: showKosherAuthority ? 'יש לבחור הכשר' : false }}
            render={({ field }) => (
              <select {...field} className="w-full pl-4 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">בחר גוף כשרות</option>
                {kosherAuthorities.map((auth) => (
                  <option key={auth.value} value={auth.value}>
                    {auth.label}
                  </option>
                ))}
              </select>
            )}
          />
          {errors.kosherAuthority && <p className="text-red-500 text-sm mt-1">{errors.kosherAuthority.message}</p>}
        </div>
      )}

      {showKosherAuthorityOther && (
        <div className="flex flex-col gap-2">
          <label htmlFor="kosherAuthorityOther" className="text-gray-700 font-semibold">שם הכשר אחר:</label>
          <input
            id="kosherAuthorityOther"
            {...register('kosherAuthorityOther', { required: showKosherAuthorityOther ? 'יש להזין שם הכשר' : false })}
            className="w-full pl-4 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="הכנס שם הכשר"
          />
          {errors.kosherAuthorityOther && <p className="text-red-500 text-sm mt-1">{errors.kosherAuthorityOther.message}</p>}
        </div>
      )}

      {showCustomCategoryName && (
        <div className="flex flex-col gap-2">
          <label htmlFor="customCategoryName" className="text-gray-700 font-semibold">שם הקטגוריה המותאמת אישית:</label>
          <input
            id="customCategoryName"
            {...register('customCategoryName', { required: showCustomCategoryName ? 'יש להזין שם קטגוריה' : false })}
            className="w-full pl-4 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="הכנס שם קטגוריה חדש"
          />
          {errors.customCategoryName && <p className="text-red-500 text-sm mt-1">{errors.customCategoryName.message}</p>}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="images" className="text-gray-700 font-semibold">העלאת תמונות:</label>
        <div className="flex items-center space-x-2">
          <label
            htmlFor="file-upload"
            className="flex items-center justify-center px-4 py-2 bg-blue-500 text-white rounded-md cursor-pointer hover:bg-blue-600 transition-colors"
          >
            <FaUpload className="text-lg" />
            <span className="ml-2">בחר תמונות</span>
          </label>
          <input
            id="file-upload"
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />
        </div>
        {selectedFiles.length > 0 && (
          <p className="text-sm text-gray-500 mt-2">
            נבחרו {selectedFiles.length} קבצים.
          </p>
        )}
        {previewImages.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {previewImages.map((image, index) => (
              <div key={index} className="relative w-24 h-24">
                <img
                  src={image}
                  alt={`Preview ${index}`}
                  className="w-full h-full object-cover rounded-md"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1 right-1 text-red-500 hover:text-red-700 transition-colors"
                >
                  <FaTimesCircle className="text-xl bg-white rounded-full" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        className="w-full py-2 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
      >
        <FaSave className="text-lg" />
        שמור
      </button>
    </form>
  );
};

export default AddLocationForm;