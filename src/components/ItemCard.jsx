import React, { useState, useEffect, useContext, useRef } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  FaFacebookF, FaTwitter, FaWhatsapp,
  FaThumbsUp, FaRegThumbsUp,
  FaHeart, FaRegHeart,
  FaLink, FaFlag, FaEye,
  FaEdit, FaTrash,
  FaEllipsisV,
  FaUser,
  FaShareAlt,
  FaMapMarkerAlt,
  FaTelegramPlane,
  FaLinkedinIn,
  FaRedditAlien,
  FaPinterestP
} from 'react-icons/fa';
import { FiMail } from 'react-icons/fi';
import { MdArrowForwardIos } from 'react-icons/md';
import { useDispatch, useSelector } from 'react-redux';
import { selectUserLikedItems } from '../features/likes/likesSlice';
import { toggleFavorite, selectFavorites } from '../features/posts/favoritesSlice';
import { AuthContext } from '../layouts/AuthLayout';
import {
  Frown, MegaphoneOff, AlertTriangle, Ban, MapPinOff, Copy, Lock, ImageOff, DollarSign, Edit as EditLucide,
} from 'lucide-react';
import viewsApi from '../api/vi';
/* ===================== Custom Alert Dialog ===================== */
const CustomAlertDialog = ({ message, type, onConfirm, onCancel, showCancel = false }) => {
  if (!message) return null;
  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[100]">
      <div className="bg-white p-6 shadow-2xl border border-gray-200 w-80 text-center rounded-xl">
        <p className={`text-lg font-semibold mb-4 ${type === 'error' ? 'text-red-600' : type === 'warning' ? 'text-amber-600' : 'text-green-600'}`}>
          {message}
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded-md ${type === 'error' ? 'bg-red-500 hover:bg-red-600' : type === 'warning' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-500 hover:bg-green-600'}`}
          >
            אישור
          </button>
          {showCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-gray-300 text-gray-800 hover:bg-gray-400 rounded-md"
            >
              ביטול
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ===================== Report Reasons ===================== */
const reportReasonsOptions = [
  { label: 'תוכן פוגעני או מעליב', value: 'offensive', icon: Frown },
  { label: 'דברי שנאה או הסתה', value: 'hate_speech', icon: MegaphoneOff },
  { label: 'מידע שגוי או מטעה', value: 'misleading_info', icon: AlertTriangle },
  { label: 'תוכן לא ראוי/בלתי הולם', value: 'inappropriate_content', icon: Ban },
  { label: 'מיקום שגוי או לא קיים', value: 'wrong_location', icon: MapPinOff },
  { label: 'תוכן כפול או ספאם', value: 'spam', icon: Copy },
  { label: 'פגיעה בפרטיות או מידע רגיש', value: 'privacy_violation', icon: Lock },
  { label: 'תמונות לא רלוונטיות / מועתקות', value: 'irrelevant_images', icon: ImageOff },
  { label: 'פרסום מסחרי לא מורשה', value: 'unauthorized_commercial', icon: DollarSign },
  { label: 'אחר (פרט)', value: 'other', icon: EditLucide },
];

/* ===================== ItemCard ===================== */
const ItemCard = ({
  title,
  description,
  images = [],
  userName,
  userId: creatorId,
  createdAt,
  commentsCount,
  itemUrl,
  itemId,
  views,
  itemType = 'post',
  category,
  location,
  onSelect,
  isSelected,
  onDeleteSuccess
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { userId: currentUserId, currentUser } = useContext(AuthContext);
  const isAdmin = currentUser?.role === 'admin';

  const likedItems = useSelector(selectUserLikedItems);
  const liked = likedItems[itemId];
  const favorites = useSelector(selectFavorites);
  const isFavorite = !!favorites[itemId];

  const [publicLikes, setPublicLikes] = useState(0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [customReportReason, setCustomReportReason] = useState('');
  const [reportReasonError, setReportReasonError] = useState('');
  const [showCustomReportReasonInput, setShowCustomReportReasonInput] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [alertDialog, setAlertDialog] = useState(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [currentViews, setCurrentViews] = useState(views);
  const hasSentView = useRef(false);

  // === Share Drawer State and Logic ===
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [copyToast, setCopyToast] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  // Check for mobile size on mount and resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize(); // Initial check
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const encodedUrl = encodeURIComponent(itemUrl || '');
  const encodedTitle = encodeURIComponent(title || '');

  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: '2-digit' })
    : 'לא סופק';

  const getImageSrc = (imageName, isDraft = false) => {
    // אם אין שם תמונה, החזר מחרוזת ריקה
    if (!imageName) return '';

    // אם הנתיב הוא כבר URL מלא (כמו Google Photos), החזר אותו כפי שהוא
    if (typeof imageName === 'string' && (imageName.startsWith('http://') || imageName.startsWith('https://'))) {
      return imageName;
    }

    // בחר את הנתיב הנכון בהתאם לפרמטר isDraft
    const imagePath = isDraft ? 'uploads/temp' : 'uploads';

    return `http://localhost:3000/${imagePath}/${imageName}`;
  };

  /* ===================== Likes (public count) ===================== */
  useEffect(() => {
    if (!itemId || !itemType) return;
    const fetchPublicLikes = async () => {
      try {
        // const res = await fetch(`http://localhost:3000/api/votes/${itemType}/${itemId}/likes`);
        const res = await fetch(`http://localhost:3000/api/votes/${itemType}/${itemId}/count`);

        const data = await res.json();
        setPublicLikes(data.totalLikes ?? 0);
      } catch (err) {
        console.error('Failed to fetch public likes count:', err);
      }
    };
    fetchPublicLikes();
  }, [itemId, itemType]);

  const handlePublicLike = async () => {
    if (!currentUserId) {
      setAlertDialog({ type: 'error', message: 'יש להתחבר כדי לבצע לייק לפריט זה.' });
      setTimeout(() => setAlertDialog(null), 3000);
      return;
    }
    try {
      if (liked) {
        await fetch(`http://localhost:3000/api/votes/${currentUserId}/${itemType}/${itemId}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        });
        // עדכון לוקאלי
        setPublicLikes((x) => Math.max(0, x - 1));
      } else {
        await fetch('http://localhost:3000/api/votes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: currentUserId,
            item_type: itemType,
            item_id: itemId,
            value: 1
          })
        });
        setPublicLikes((x) => x + 1);
      }
      // רענון מ־API (מבטיח סנכרון)
      const res = await fetch(`http://localhost:3000/api/votes/${itemType}/${itemId}`);
      const data = await res.json();
      setPublicLikes(data.totalLikes ?? 0);
    } catch (err) {
      console.error('שגיאה בשליחת לייק:', err);
      setAlertDialog({ type: 'error', message: 'שגיאה בשליחת לייק. אנא נסה שוב.' });
      setTimeout(() => setAlertDialog(null), 3000);
    }
  };

  /* ===================== Favorites ===================== */
  const handleToggleFavorite = () => {
    if (!currentUserId) {
      setAlertDialog({ type: 'error', message: 'יש להתחבר כדי להוסיף פריטים למועדפים.' });
      setTimeout(() => setAlertDialog(null), 3000);
      return;
    }
    dispatch(toggleFavorite(itemId));
    setAlertDialog({ type: 'success', message: `פריט ${isFavorite ? 'הוסר מ' : 'נוסף ל'}מועדפים!` });
    setTimeout(() => setAlertDialog(null), 2000);
  };

  /* ===================== Delete ===================== */
  const handleDelete = async () => {
    setShowDeleteModal(false);
    if (!currentUserId) {
      setAlertDialog({ type: 'error', message: 'יש להתחבר כדי למחוק פריטים.' });
      setTimeout(() => setAlertDialog(null), 3000);
      return;
    }
    try {
      const res = await fetch(`http://localhost:3000/api/${itemType}s/${itemId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        setAlertDialog({ type: 'success', message: 'הפריט נמחק בהצלחה!' });
        if (onDeleteSuccess) onDeleteSuccess(itemId);
      } else {
        const errorData = await res.json();
        setAlertDialog({ type: 'error', message: errorData.error || 'מחיקה נכשלה.' });
      }
    } catch (err) {
      console.error('ItemCard: שגיאה במחיקה:', err);
      setAlertDialog({ type: 'error', message: 'שגיאה במחיקה. אנא נסה שוב.' });
    } finally {
      setTimeout(() => setAlertDialog(null), 3000);
    }
  };

  /* ===================== Views ===================== */
  useEffect(() => {
    if (!itemId || !itemType) return;
    const viewedKey = `viewed-${itemType}-${itemId}`;

    // מונע ממונה הצפיות להתעדכן שוב באותו סשן
    if (sessionStorage.getItem(viewedKey) === 'true') return;
    sessionStorage.setItem(viewedKey, 'true');

    const updateViews = async () => {
      try {
        // שימוש בפונקציה מה-API במקום ב-fetch ישיר
        const updatedViews = await viewsApi.updateViewCount({ itemType, itemId });
        if (updatedViews !== undefined) {
          setCurrentViews(updatedViews);
        }
      } catch (error) {
        console.error('⚠️ שגיאה בשליחת צפייה:', error);
      }
    };
    updateViews();
  }, [itemId, itemType]);
  /* ===================== Report ===================== */
  const handleReportSubmit = async () => {
    setReportReasonError('');
    if (!currentUserId) {
      setAlertDialog({ type: 'error', message: 'יש להתחבר כדי לדווח על פריטים.' });
      setTimeout(() => setAlertDialog(null), 3000);
      return;
    }
    let finalReason = reportReason;
    if (reportReason === 'other') {
      if (!customReportReason.trim()) {
        setReportReasonError('אנא פרט את סיבת הדיווח.');
        return;
      }
      finalReason = `Other: ${customReportReason.trim()}`;
    } else if (!reportReason) {
      setReportReasonError('אנא בחר סיבת דיווח.');
      return;
    }
    try {
      const res = await fetch('http://localhost:3000/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_type: itemType,
          item_id: itemId,
          user_id: currentUserId,
          reason: finalReason
        })
      });
      if (res.ok) {
        setAlertDialog({ type: 'success', message: '✅ הדיווח נשלח בהצלחה!' });
        setShowReportForm(false);
        setReportReason('');
        setCustomReportReason('');
        setShowCustomReportReasonInput(false);
      } else {
        setAlertDialog({ type: 'error', message: '❌ נכשל בשליחת דיווח.' });
      }
    } catch (err) {
      console.error('שגיאה בשליחת דיווח:', err);
      setAlertDialog({ type: 'error', message: 'שגיאה בשליחת דיווח. אנא נסה שוב.' });
    } finally {
      setTimeout(() => setAlertDialog(null), 3000);
    }
  };

  const handleReportReasonChange = (value) => {
    setReportReason(value);
    setReportReasonError('');
    setShowCustomReportReasonInput(value === 'other');
    if (value !== 'other') setCustomReportReason('');
  };

  /* ===================== Images Carousel ===================== */
  const handlePrevImage = () => {
    setCurrentImageIndex((prevIndex) => (prevIndex - 1 + images.length) % images.length);
  };
  const handleNextImage = () => {
    setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  /* ===================== Edit / View Profile ===================== */
  const handleEdit = () => {
    setShowOptionsMenu(false);
    if (itemType === 'location') {
      navigate(`/add-place/${itemId}?type=location`);
    } else if (itemType === 'post') {
      navigate(`/add-post/${itemId}?type=post`);
    }
  };
  const handleViewCreatorProfile = () => {
    setShowOptionsMenu(false);
    navigate(`/user-profile-view/${creatorId}`);
  };

  const canEditOrDelete = currentUserId && (currentUserId === creatorId || isAdmin);

  /* ===================== Share Drawer Helpers ===================== */
  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyToast('✅ הועתק ללוח!');
    } catch {
      setCopyToast('❌ נכשל בהעתקה');
    } finally {
      setTimeout(() => setCopyToast(null), 2500);
    }
  };

  const embedHtml = `<a href="${itemUrl}" title="${title}">${title}</a>`;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowSharePanel(false);
    };
    if (showSharePanel) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSharePanel]);

  /* ===================== Render ===================== */
  return (
    <div
      className={`w-full max-w-xl mx-auto my-4 border border-[#b8860b] rounded-2xl bg-white shadow-sm overflow-hidden flex flex-col relative p-4 ${isSelected && onSelect ? 'shadow-md ring-2 ring-golden-brown-light' : ''}`}
      style={{ cursor: 'default' }}
    >
      {/* Alerts */}
      <CustomAlertDialog
        message={alertDialog?.message}
        type={alertDialog?.type}
        onConfirm={() => setAlertDialog(null)}
        showCancel={false}
      />
      {showDeleteModal && (
        <CustomAlertDialog
          message="האם אתה בטוח שברצונך למחוק את הפריט?"
          type="warning"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteModal(false)}
          showCancel={true}
        />
      )}

      {/* Views Counter */}
      <div className="absolute top-4 left-4 flex items-center gap-1 text-gray-600 text-xs z-10 bg-white/80 px-2 py-1 rounded-md">
        <FaEye size={14} />
        <span>{currentViews}</span>
      </div>

      {/* Options menu */}
      {canEditOrDelete && (
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={() => setShowOptionsMenu(!showOptionsMenu)}
            className="p-1 text-gray-700 hover:text-gray-900 focus:outline-none"
            aria-label="אפשרויות"
          >
            <FaEllipsisV size={18} />
          </button>
          {showOptionsMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 shadow-lg rounded-lg py-1 ring-1 ring-black/5">
              <button
                onClick={handleEdit}
                className="w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
              >
                <FaEdit /> ערוך
              </button>
              <button
                onClick={() => { setShowDeleteModal(true); setShowOptionsMenu(false); }}
                className="w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-gray-100 flex items-center gap-2"
              >
                <FaTrash /> מחק
              </button>
              <button
                onClick={handleViewCreatorProfile}
                className="w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
              >
                <FaUser /> צפה בפרופיל יוצר
              </button>
            </div>
          )}
        </div>
      )}

      {/* Title */}
      <div className="w-full text-center pt-2 pb-1">
        <h2 className="text-3xl font-extrabold text-[#8B4513] mb-2 leading-tight">{title}</h2>
      </div>

      {/* Body */}
      <div className="flex flex-col md:flex-row w-full flex-grow">
        {/* Gallery */}
        <div className="w-full md:w-2/5 flex flex-col items-center justify-center relative p-2">
          {images.length > 0 ? (
            <>
              <div className="w-full h-48 md:h-full flex items-center justify-center relative rounded-xl overflow-hidden border border-gray-200">
                <img
                  src={getImageSrc(images[currentImageIndex])}
                  alt={title}
                  className="object-cover w-full h-full bg-gray-100"
                />
                {images.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-[#8B4513] text-white text-xl hover:bg-[#b8860b] rounded-full w-9 h-9 flex items-center justify-center"
                      aria-label="Previous image"
                    >
                      &#10094;
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#8B4513] text-white text-xl hover:bg-[#b8860b] rounded-full w-9 h-9 flex items-center justify-center"
                      aria-label="Next image"
                    >
                      &#10095;
                    </button>
                  </>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex justify-center mt-2 gap-1">
                  {images.map((_, idx) => (
                    <span
                      key={idx}
                      className={`block w-2 h-2 rounded-full cursor-pointer ${idx === currentImageIndex ? 'bg-[#b8860b]' : 'bg-gray-300'}`}
                      onClick={() => setCurrentImageIndex(idx)}
                      aria-label={`Go to image ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-48 md:h-full flex items-center justify-center bg-gray-100 rounded-xl">
              <span className="text-gray-500">אין תמונה זמינה</span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="w-full md:w-3/5 px-4 py-2 flex flex-col justify-start text-left overflow-hidden">
          <p className="text-lg text-gray-800 mb-4 leading-relaxed">{description}</p>
          <div className="text-base text-gray-700 mb-2">קטגוריה: <span className="font-semibold">{category || 'לא סופק'}</span></div>
          <div className="text-base text-gray-700 mb-2 flex items-center gap-1">
            מיקום: <span className="font-semibold">{location || 'לא סופק'}</span>
          </div>
          <div className="text-sm text-gray-500 mb-1.5">נוצר בתאריך: {formattedDate}</div>
          {/* <div className="text-sm text-gray-500 mb-1.5">נוצר על ידי: {userName || 'אנונימי'}</div> */}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-col md:flex-row items-center justify-between w-full px-4 py-3 border-t border-gray-200 bg-white rounded-b-xl">
        <div className="flex items-center gap-4 text-gray-700 text-base">
          <button onClick={handlePublicLike} className="flex items-center gap-1 hover:text-blue-600 transition-colors" disabled={!currentUserId}>
            {liked ? <FaThumbsUp size={18} className="text-blue-600" /> : <FaRegThumbsUp size={18} />}
            <span className="text-sm">{publicLikes}</span>
          </button>
          <button onClick={handleToggleFavorite} className="flex items-center gap-1 hover:text-rose-500 transition-colors" disabled={!currentUserId}>
            {isFavorite ? <FaHeart size={18} className="text-rose-500" /> : <FaRegHeart size={18} />}
          </button>
          <button onClick={() => setShowSharePanel(true)} className="flex items-center gap-1 hover:text-gray-900 transition-colors">
            <FaShareAlt size={18} />
            <span>שתף</span>
          </button>
          <button onClick={() => setShowReportForm(!showReportForm)} className="flex items-center gap-1 hover:text-red-600 transition-colors" disabled={!currentUserId}>
            <FaFlag size={18} />
            <span>דיווח</span>
          </button>
        </div>

        <RouterLink
          to={itemUrl}
          className="flex items-center text-golden-brown-dark font-bold hover:underline transition duration-200 text-base ml-auto"
          style={{ minWidth: 120, cursor: 'pointer' }}
        >
          <span>הצג עוד</span>
          <MdArrowForwardIos size={14} className="mr-1 mt-0.5" />
        </RouterLink>
      </div>

      {/* Report Form */}
      {showReportForm && (
        <div className="mt-1 px-4 pb-3 w-full bg-gray-50 border-t border-gray-200 pt-4 rounded-b-xl">
          <h4 className="text-lg font-bold text-gray-800 mb-3 text-right">בחר סיבת דיווח:</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {reportReasonsOptions.map((option) => {
              const IconComponent = option.icon;
              const active = reportReason === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => handleReportReasonChange(option.value)}
                  className={`flex items-center justify-start gap-2 px-4 py-2 rounded-lg transition text-right border ${active ? 'bg-golden-brown text-white border-golden-brown' : 'bg-white text-gray-700 hover:bg-gray-100 border-gray-200'}`}
                >
                  {IconComponent && <IconComponent size={16} />}
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              );
            })}
          </div>
          {reportReasonError && <p className="text-red-500 text-xs mt-2 text-right">{reportReasonError}</p>}

          {showCustomReportReasonInput && (
            <textarea
              value={customReportReason}
              onChange={(e) => setCustomReportReason(e.target.value)}
              placeholder="אנא פרט את סיבת הדיווח..."
              className="w-full border p-2 text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-golden-brown-light mt-3"
              rows="3"
            />
          )}
          <div className="flex items-center gap-2 mt-3">
            <button onClick={handleReportSubmit} className="bg-red-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-600">
              שלח דיווח
            </button>
            <button onClick={() => setShowReportForm(false)} className="bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-400">
              בטל
            </button>
          </div>
        </div>
      )}

      {/* ===================== Share Panel (Conditional Rendering) ===================== */}
      <div className={`fixed inset-0 z-[99] ${showSharePanel ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {/* Overlay */}
        <div
          className={`absolute inset-0 bg-black transition-opacity duration-300 ${showSharePanel ? 'opacity-50' : 'opacity-0'}`}
          onClick={() => setShowSharePanel(false)}
        />
        {/* Panel - Desktop */}
        {!isMobile && (
          <aside
            className={`absolute right-0 top-0 h-full w-[380px] max-w-[92vw] bg-white shadow-2xl border-l border-gray-200 transform transition-transform duration-300 ${showSharePanel ? 'translate-x-0' : 'translate-x-full'}`}
            role="dialog"
            aria-modal="true"
          >
            <div className="h-full flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-golden-brown/10 flex items-center justify-center">
                    <FaMapMarkerAlt className="text-golden-brown" />
                  </div>
                  <div className="flex flex-col">
                    <h3 className="text-xl font-extrabold text-gray-900 leading-tight">{title}</h3>
                    <span className="text-xs text-gray-500">{location || 'מיקום לא זמין'}</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowSharePanel(false)}
                  className="text-gray-500 hover:text-gray-800 text-xl"
                  aria-label="סגור"
                >
                  ✕
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {/* Preview */}
                {images?.length > 0 && (
                  <div className="mb-4">
                    <img
                      src={getImageSrc(images[0])}
                      alt={title}
                      className="w-full h-40 object-cover rounded-xl border border-gray-200"
                    />
                  </div>
                )}

                {/* Link box */}
                <div className="mb-5">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">קישור לשיתוף</label>
                  <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-2 border border-gray-200">
                    <input
                      type="text"
                      value={itemUrl || ''}
                      readOnly
                      className="flex-1 bg-transparent text-[15px] text-gray-800 font-medium outline-none"
                    />
                    <button
                      onClick={() => handleCopy(itemUrl || '')}
                      className="px-3 py-1.5 bg-golden-brown text-white rounded-md text-sm hover:bg-[#b8860b]"
                    >
                      העתק
                    </button>
                  </div>
                </div>

                {/* Social grid */}
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">שתף ברשתות חברתיות</h4>
                  <div className="grid grid-cols-4 gap-3">
                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#1877F2]/10 hover:bg-[#1877F2]/20 transition"
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בפייסבוק"
                    >
                      <FaFacebookF size={22} className="text-[#1877F2]" />
                      <span className="text-xs font-medium text-gray-700">Facebook</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 transition"
                      href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בטוויטר"
                    >
                      <FaTwitter size={22} className="text-[#1DA1F2]" />
                      <span className="text-xs font-medium text-gray-700">Twitter</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#25D366]/10 hover:bg-[#25D366]/20 transition"
                      href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בוואטסאפ"
                    >
                      <FaWhatsapp size={22} className="text-[#25D366]" />
                      <span className="text-xs font-medium text-gray-700">WhatsApp</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#0088cc]/10 hover:bg-[#0088cc]/20 transition"
                      href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בטלגרם"
                    >
                      <FaTelegramPlane size={22} className="text-[#0088cc]" />
                      <span className="text-xs font-medium text-gray-700">Telegram</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 transition"
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בלינקדאין"
                    >
                      <FaLinkedinIn size={22} className="text-[#0A66C2]" />
                      <span className="text-xs font-medium text-gray-700">LinkedIn</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#FF4500]/10 hover:bg-[#FF4500]/20 transition"
                      href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף ברדיט"
                    >
                      <FaRedditAlien size={22} className="text-[#FF4500]" />
                      <span className="text-xs font-medium text-gray-700">Reddit</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-[#E60023]/10 hover:bg-[#E60023]/20 transition"
                      href={`https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`}
                      target="_blank" rel="noreferrer"
                      title="שיתוף בפינטרסט"
                    >
                      <FaPinterestP size={22} className="text-[#E60023]" />
                      <span className="text-xs font-medium text-gray-700">Pinterest</span>
                    </a>

                    <a
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-rose-600/10 hover:bg-rose-600/20 transition"
                      href={`https://mail.google.com/mail/u/0/?view=cm&fs=1&su=${encodedTitle}&body=${encodedUrl}`}
                      title="שליחה במייל"
                    >
                      <FiMail size={22} className="text-rose-600" />
                      <span className="text-xs font-medium text-gray-700">Email</span>
                    </a>
                  </div>
                </div>

                {copyToast && (
                  <div className="mt-3 text-center text-sm font-semibold text-emerald-600">
                    {copyToast}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
        {/* Panel - Mobile */}
        {isMobile && (
          <aside
            className={`absolute bottom-0 left-0 w-full bg-white shadow-2xl rounded-t-2xl transform transition-transform duration-300 p-5 ${showSharePanel ? 'translate-y-0' : 'translate-y-full'}`}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-4">
                <h3 className="text-xl font-extrabold text-gray-900 leading-tight text-right w-full">שתף</h3>
                <button
                  onClick={() => setShowSharePanel(false)}
                  className="text-gray-500 hover:text-gray-800 text-xl absolute left-5"
                  aria-label="סגור"
                >
                  ✕
                </button>
              </div>

              {/* Social grid */}
              <div className="grid grid-cols-4 gap-4 justify-items-center">
                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בפייסבוק"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#1877F2]/10 hover:bg-[#1877F2]/20 transition">
                    <FaFacebookF size={22} className="text-[#1877F2]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Facebook</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בוואטסאפ"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#25D366]/10 hover:bg-[#25D366]/20 transition">
                    <FaWhatsapp size={22} className="text-[#25D366]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">WhatsApp</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בטלגרם"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#0088cc]/10 hover:bg-[#0088cc]/20 transition">
                    <FaTelegramPlane size={22} className="text-[#0088cc]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Telegram</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://mail.google.com/mail/u/0/?view=cm&fs=1&su=${encodedTitle}&body=${encodedUrl}`}
                  title="שליחה במייל"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-rose-600/10 hover:bg-rose-600/20 transition">
                    <FiMail size={22} className="text-rose-600" />

                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Email</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בטוויטר"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 transition">
                    <FaTwitter size={22} className="text-[#1DA1F2]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Twitter</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בלינקדאין"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 transition">
                    <FaLinkedinIn size={22} className="text-[#0A66C2]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">LinkedIn</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף ברדיט"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#FF4500]/10 hover:bg-[#FF4500]/20 transition">
                    <FaRedditAlien size={22} className="text-[#FF4500]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Reddit</span>
                </a>

                <a
                  className="flex flex-col items-center gap-1"
                  href={`https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`}
                  target="_blank" rel="noreferrer"
                  title="שיתוף בפינטרסט"
                >
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-[#E60023]/10 hover:bg-[#E60023]/20 transition">
                    <FaPinterestP size={22} className="text-[#E60023]" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 mt-1">Pinterest</span>
                </a>
              </div>

              {/* Link box */}
              <div className="mt-6 mb-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2 text-right">העתק קישור</label>
                <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-2 border border-gray-200">
                  <input
                    type="text"
                    value={itemUrl || ''}
                    readOnly
                    className="flex-1 bg-transparent text-[15px] text-gray-800 font-medium outline-none text-right"
                    dir="ltr"
                  />
                  <button
                    onClick={() => handleCopy(itemUrl || '')}
                    className="px-3 py-1.5 bg-golden-brown text-white rounded-md text-sm hover:bg-[#b8860b]"
                  >
                    העתק
                  </button>
                </div>
              </div>

              {copyToast && (
                <div className="mt-3 text-center text-sm font-semibold text-emerald-600">
                  {copyToast}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default ItemCard;
