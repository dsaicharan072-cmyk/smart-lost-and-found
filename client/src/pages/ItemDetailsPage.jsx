import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Tag,
  User as UserIcon,
  ShieldCheck,
  GitCompare,
  ArrowLeft,
  Package,
  CheckCircle2,
  X,
  Trash2,
} from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LocationMap from '../components/LocationMap';
import { formatDate, REPORT_TYPE_BADGE, STATUS_BADGE_MAP } from '../utils/formatters';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [weights, setWeights] = useState(null);
  const [loading, setLoading] = useState(true);

  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [ownershipDescription, setOwnershipDescription] = useState('');
  const [privateProof, setPrivateProof] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    const loadItemAndMatches = async () => {
      setLoading(true);
      try {
        const [itemRes, matchRes] = await Promise.all([
          api.get(`/items/${id}`),
          api.get(`/matches/${id}`),
        ]);
        setItem(itemRes.data.item);
        setMatches(matchRes.data.matches || []);
        setWeights(matchRes.data.weights || null);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadItemAndMatches();
  }, [id]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (ownershipDescription.trim().length < 10) {
      toast.error('Please provide at least 10 characters explaining your claim.');
      return;
    }

    setSubmittingClaim(true);
    try {
      const { data } = await api.post('/claims', {
        itemId: item._id,
        ownershipDescription: ownershipDescription.trim(),
        privateProof: privateProof.trim(),
      });
      toast.success(data.message);
      setClaimModalOpen(false);
      setOwnershipDescription('');
      setPrivateProof('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    try {
      await api.delete(`/items/${item._id}`);
      toast.success('Report deleted.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 animate-pulse space-y-6">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="h-80 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Item report not found</h1>
        <Link to="/browse" className="mt-4 inline-block text-sm font-semibold text-blue-600">
          Back to Browse Items
        </Link>
      </div>
    );
  }

  const isOwner = user && String(user._id) === String(item.reportedBy?._id);
  const canDelete = isOwner || user?.role === 'admin';
  const imageUrl = resolveImageUrl(item.image);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Items
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Item Card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="h-72 sm:h-80 w-full bg-slate-100 flex items-center justify-center overflow-hidden">
              {imageUrl ? (
                <img src={imageUrl} alt={item.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Package className="h-12 w-12 stroke-[1.5]" />
                  <span className="mt-2 text-xs font-medium">No photo uploaded</span>
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      REPORT_TYPE_BADGE[item.reportType]
                    }`}
                  >
                    {item.reportType}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                      STATUS_BADGE_MAP[item.status]
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {canDelete && (
                  <button
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Report
                  </button>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-bold text-slate-900">{item.title}</h1>

              <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {item.description}
              </p>

              {item.identifyingCharacteristics && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-800">
                    Identifying Characteristics
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{item.identifyingCharacteristics}</p>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm">
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Tag className="h-4 w-4 text-slate-400" />
                  <span>
                    <strong className="text-slate-900">Category:</strong> {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>
                    <strong className="text-slate-900">Date:</strong>{' '}
                    {formatDate(item.dateOfIncident)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-600 sm:col-span-2">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Location:</strong> {item.locationName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Map Preview if coordinates available */}
          {typeof item.latitude === 'number' && typeof item.longitude === 'number' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Approximate Campus Location
              </h2>
              <LocationMap
                latitude={item.latitude}
                longitude={item.longitude}
                label={item.locationName}
                height="240px"
              />
            </div>
          )}

          {/* Rule-Based Matching Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitCompare className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Rule-Based Potential Matches ({matches.length})
                </h2>
              </div>
              {weights && (
                <span className="text-[11px] text-slate-500">
                  Weights: Cat {Math.round(weights.category)}% &bull; Name{' '}
                  {Math.round(weights.name)}% &bull; Desc {Math.round(weights.description)}% &bull;
                  Loc {Math.round(weights.location)}% &bull; Date {Math.round(weights.date)}%
                </span>
              )}
            </div>

            {matches.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No opposite-type reports currently meet the minimum similarity threshold.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {matches.map((m) => (
                  <div
                    key={m.item._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            {m.score}% Match
                          </span>
                          <span className="text-xs font-medium capitalize text-slate-500">
                            {m.item.reportType} &bull; {m.item.locationName}
                          </span>
                        </div>
                        <Link
                          to={`/items/${m.item._id}`}
                          className="mt-1.5 block text-sm font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {m.item.title}
                        </Link>
                      </div>
                      <Link
                        to={`/items/${m.item._id}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-900 hover:text-white transition-colors shrink-0"
                      >
                        Review
                      </Link>
                    </div>

                    {m.reasons?.length > 0 && (
                      <ul className="mt-2.5 space-y-1">
                        {m.reasons.map((r, idx) => (
                          <li
                            key={idx}
                            className="flex items-center gap-1.5 text-xs text-slate-600"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Reporter & Action */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">Reported By</h2>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {item.reportedBy?.name || 'Campus Member'}
                </p>
                <p className="text-xs text-slate-500">Reported {formatDate(item.createdAt)}</p>
              </div>
            </div>

            {item.reportedBy?.email && (
              <p className="mt-3 text-xs text-slate-600">Email: {item.reportedBy.email}</p>
            )}
            {item.reportedBy?.phone && (
              <p className="mt-1 text-xs text-slate-600">Phone: {item.reportedBy.phone}</p>
            )}

            <div className="mt-6 border-t border-slate-100 pt-5">
              {item.status === 'returned' ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800 text-center">
                  This item has been verified and returned to its owner.
                </div>
              ) : isOwner ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 text-center">
                  You submitted this report. Check your dashboard or notifications for claim updates.
                </div>
              ) : user ? (
                <button
                  onClick={() => setClaimModalOpen(true)}
                  className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-xs"
                >
                  {item.reportType === 'found' ? 'Claim This Item' : 'I Found This Item'}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="block w-full text-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-600 transition-colors"
                >
                  Sign in to {item.reportType === 'found' ? 'Claim Item' : 'Respond'}
                </Link>
              )}

              <p className="mt-3 flex items-start gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
                <span>
                  Ownership claims and private proof are reviewed securely by campus
                  administrators.
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Claim Submission Modal */}
      {claimModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {item.reportType === 'found' ? 'Submit Ownership Claim' : 'Report Found Match'}
              </h3>
              <button
                onClick={() => setClaimModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Distinguishing Features / Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={ownershipDescription}
                  onChange={(e) => setOwnershipDescription(e.target.value)}
                  placeholder="Describe unique marks, contents, or details that prove ownership..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Private Proof of Ownership{' '}
                  <span className="font-normal text-slate-400">(visible only to admins)</span>
                </label>
                <textarea
                  rows={2}
                  value={privateProof}
                  onChange={(e) => setPrivateProof(e.target.value)}
                  placeholder="Serial number, receipt details, lock screen wallpaper, or ID number..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submittingClaim ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
