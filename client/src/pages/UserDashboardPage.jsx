import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  PlusCircle,
  Search,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import { formatDate, REPORT_TYPE_BADGE, STATUS_BADGE_MAP } from '../utils/formatters';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [claimsData, setClaimsData] = useState({ submittedClaims: [], claimsOnMyItems: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('reports');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, claimsRes] = await Promise.all([
          api.get('/items/dashboard/me'),
          api.get('/claims/my'),
        ]);
        setDashboard(dashRes.data.dashboard);
        setClaimsData({
          submittedClaims: claimsRes.data.submittedClaims || [],
          claimsOnMyItems: claimsRes.data.claimsOnMyItems || [],
        });
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your lost &amp; found reports, matches, and ownership claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <PlusCircle className="h-4 w-4 text-emerald-600" />
            Report Found
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Search className="h-4 w-4" />
            Browse
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Reports</span>
            <FileText className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{dashboard?.totalReports ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Lost</span>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{dashboard?.activeLost ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Found Reports</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{dashboard?.foundReports ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Claims</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{dashboard?.pendingClaims ?? 0}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 border-b border-slate-200 flex gap-6">
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'reports'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Recently Updated Reports ({dashboard?.recentReports?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('claims')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'claims'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          My Claims ({claimsData.submittedClaims.length})
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'reports' ? (
          dashboard?.recentReports?.length ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="divide-y divide-slate-100">
                {dashboard.recentReports.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            REPORT_TYPE_BADGE[item.reportType]
                          }`}
                        >
                          {item.reportType}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            STATUS_BADGE_MAP[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="text-xs text-slate-400">{item.category}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-500">
                        {item.locationName} &bull; Updated {formatDate(item.updatedAt)}
                      </p>
                    </div>

                    <Link
                      to={`/items/${item._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-900 hover:text-white transition-colors shrink-0"
                    >
                      View &amp; Matches
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No reports submitted yet"
              description="Report a lost or found item to start tracking matches."
              actionLabel="Report Lost Item"
              actionTo="/report-lost"
            />
          )
        ) : claimsData.submittedClaims.length ? (
          <div className="space-y-4">
            {claimsData.submittedClaims.map((claim) => (
              <div
                key={claim._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGE_MAP[claim.status]
                        }`}
                      >
                        {claim.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-400">
                        Submitted {formatDate(claim.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                      {claim.itemId?.title || 'Item Report'}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{claim.ownershipDescription}</p>
                    {claim.adminRemarks && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-700 border border-slate-200">
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                        <span>
                          <strong>Admin Note:</strong> {claim.adminRemarks}
                        </span>
                      </p>
                    )}
                  </div>
                  {claim.itemId?._id && (
                    <Link
                      to={`/items/${claim.itemId._id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                    >
                      View Item
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No claims submitted"
            description="When you find a matching item on CampusFind, submit an ownership claim to verify it."
            actionLabel="Browse Found Items"
            actionTo="/browse?reportType=found"
          />
        )}
      </div>
    </div>
  );
}
