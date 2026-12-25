import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, MapPin, ShieldAlert, ArrowRight, Image as ImageIcon } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ITEM_CATEGORIES } from '../utils/formatters';
import LocationMap from '../components/LocationMap';

export default function ReportItemPage({ reportType = 'lost' }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isLost = reportType === 'lost';

  const [categories, setCategories] = useState(ITEM_CATEGORIES);
  const [form, setForm] = useState({
    title: '',
    category: 'Electronics',
    description: '',
    dateOfIncident: new Date().toISOString().split('T')[0],
    locationName: '',
    identifyingCharacteristics: '',
    contactPreference: 'in_app',
    latitude: null,
    longitude: null,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/items/categories')
      .then(({ data }) => {
        if (data.categories?.length) {
          setCategories(data.categories.map((c) => c.name));
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 2) {
      setError('Item name must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Please provide a detailed description (at least 10 characters).');
      return;
    }
    if (!form.locationName.trim()) {
      setError('Please specify the approximate campus location.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('title', form.title.trim());
      payload.append('category', form.category);
      payload.append('description', form.description.trim());
      payload.append('reportType', reportType);
      payload.append('dateOfIncident', form.dateOfIncident);
      payload.append('locationName', form.locationName.trim());
      payload.append('identifyingCharacteristics', form.identifyingCharacteristics.trim());
      payload.append('contactPreference', form.contactPreference);
      if (form.latitude !== null && form.longitude !== null) {
        payload.append('latitude', form.latitude);
        payload.append('longitude', form.longitude);
      }
      if (imageFile) {
        payload.append('image', imageFile);
      }

      const { data } = await api.post('/items', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(
        data.suggestedMatchesCount > 0
          ? `Report submitted! Found ${data.suggestedMatchesCount} potential match(es).`
          : data.message
      );
      navigate(`/items/${data.item._id}`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            isLost ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {isLost ? 'Lost Item Report' : 'Found Item Report'}
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {isLost ? 'Report a Lost Belonging' : 'Report a Found Belonging'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isLost
            ? 'Provide accurate details so our rule-based matcher can surface potential matches.'
            : 'Help return this item safely. Sensitive identifying details are kept private from public listings.'}
        </p>
      </div>

      {!isLost && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-semibold">Privacy &amp; Anti-Fraud Protection</p>
            <p className="mt-0.5 text-amber-800">
              Do not include serial numbers, PINs, or exact inner contents in the public
              description. Put those in &ldquo;Private Identifying Characteristics&rdquo; so only
              administrators can verify true owners.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Item Name *
            </label>
            <input
              type="text"
              name="title"
              required
              value={form.title}
              onChange={handleChange}
              placeholder={isLost ? 'e.g., Black Wildcraft Backpack' : 'e.g., White Earbuds Case'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Category *
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            name="description"
            required
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="Describe color, brand, size, or general appearance (at least 10 characters)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isLost ? 'Date Lost *' : 'Date Found *'}
            </label>
            <input
              type="date"
              name="dateOfIncident"
              required
              max={new Date().toISOString().split('T')[0]}
              value={form.dateOfIncident}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isLost ? 'Approximate Location *' : 'Location Found *'}
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                name="locationName"
                required
                value={form.locationName}
                onChange={handleChange}
                placeholder="e.g., Central Library 2nd Floor"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        </div>

        {/* Interactive Campus Map Picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Pin Location on Map <span className="font-normal text-slate-400">(optional)</span>
            </label>
            {form.latitude && (
              <span className="text-[11px] font-medium text-blue-600">
                Selected: {form.latitude}, {form.longitude}
              </span>
            )}
          </div>
          <LocationMap
            interactive
            latitude={form.latitude}
            longitude={form.longitude}
            height="200px"
            onSelectLocation={(lat, lng) =>
              setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Click anywhere on the map to drop a pin for more accurate location matching.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {isLost
              ? 'Additional Identifying Characteristics (optional)'
              : 'Private Identifying Details / Storage Note (hidden from public)'}
          </label>
          <textarea
            name="identifyingCharacteristics"
            rows={2}
            value={form.identifyingCharacteristics}
            onChange={handleChange}
            placeholder={
              isLost
                ? 'Stickers, scratches, contents inside, serial number suffix...'
                : 'Unique marks or contents used to verify the real owner (not shown publicly)...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Contact Preference
            </label>
            <select
              name="contactPreference"
              value={form.contactPreference}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="in_app">In-App Claims &amp; Notifications (Recommended)</option>
              <option value="email">Show Email to Logged-In Users</option>
              <option value="phone">Show Phone Number</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Item Photo <span className="font-normal text-slate-400">(optional, max 5 MB)</span>
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-2.5 text-xs font-medium text-slate-600 hover:border-blue-400 hover:bg-blue-50/40 transition-colors">
              <Upload className="h-4 w-4 text-slate-400" />
              <span>{imageFile ? imageFile.name : 'Upload JPEG, PNG, or WebP'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {imagePreview && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <img
              src={imagePreview}
              alt="Preview"
              className="h-16 w-16 rounded-lg object-cover border border-slate-200"
            />
            <div className="text-xs text-slate-600 flex-1">
              <p className="font-semibold flex items-center gap-1">
                <ImageIcon className="h-3.5 w-3.5" /> Image ready for upload
              </p>
              <button
                type="button"
                onClick={() => {
                  setImageFile(null);
                  setImagePreview('');
                }}
                className="mt-1 text-red-600 hover:underline font-medium"
              >
                Remove image
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60 transition-colors"
          >
            {submitting
              ? 'Submitting...'
              : isLost
                ? 'Submit Lost Report'
                : 'Submit Found Report'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
