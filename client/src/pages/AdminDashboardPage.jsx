import { useEffect, useState } from 'react';
import {
  Users,
  FileText,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Trash2,
  Plus,
  XCircle,
  Check,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, STATUS_BADGE_MAP, REPORT_TYPE_BADGE } from '../utils/formatters';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [tab, setTab] = useState('claims');
  const [stats, setStats] = useState(null);
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCatName, setNewCatName] = useState('');
  const [remarksMap, setRemarksMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [dashRes, claimsRes, itemsRes, usersRes, catRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/claims'),
        api.get('/admin/items'),
        api.get('/admin/users'),
        api.get('/items/categories'),
      ]);
      setStats(dashRes.data.stats);
      setClaims(claimsRes.data.claims || []);
      setItems(itemsRes.data.items || []);
      setUsers(usersRes.data.users || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const handleClaimAction = async (claimId, status, handoverConfirmed = false) => {
    try {
      const { data } = await api.patch(`/claims/${claimId}/status`, {
        status,
        adminRemarks: remarksMap[claimId] || '',
        handoverConfirmed,
      });
      toast.success(data.message);
      loadAllAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleModerateItem = async (itemId, status) => {
    try {
      await api.patch(`/admin/items/${itemId}/moderate`, { status });
      toast.success(`Item marked as ${status}.`);
      loadAllAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle-status`);
      toast.success(data.message);
      loadAllAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.post('/admin/categories', { name: newCatName.trim() });
      setNewCatName('');
      toast.success('Category added.');
      loadAllAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await api.delete(`/admin/categories/${catId}`);
      toast.success('Category deleted.');
      loadAllAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-pulse space-y-6">
        <div className="h-8 w-56 rounded bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Administrator Dashboard</h1>
          <p className="text-xs text-slate-500">
            Verify ownership claims, moderate reports, and manage campus categories.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Users', val: stats?.totalUsers, icon: Users },
          { label: 'Lost Reports', val: stats?.totalLost, icon: FileText },
          { label: 'Found Reports', val: stats?.totalFound, icon: FileText },
          { label: 'Active Reports', val: stats?.activeReports, icon: Clock },
          { label: 'Pending Claims', val: stats?.pendingClaims, icon: Clock },
          { label: 'Returned Items', val: stats?.returnedItems, icon: CheckCircle2 },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <card.icon className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{card.val ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'claims', label: `Claims (${claims.length})` },
          { id: 'items', label: `Reports (${items.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'categories', label: `Categories (${categories.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Claims */}
      {tab === 'claims' && (
        <div className="mt-6 space-y-4">
          {claims.map((claim) => (
            <div
              key={claim._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                      {formatDate(claim.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    {claim.itemId?.title || 'Deleted Item'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Claimant: {claim.claimantId?.name} ({claim.claimantId?.email})
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <p className="font-semibold text-slate-800">Ownership Description</p>
                  <p className="mt-1 text-slate-600">{claim.ownershipDescription}</p>
                </div>
                <div className="rounded-xl bg-blue-50/50 p-3.5 border border-blue-100">
                  <p className="font-semibold text-blue-900">Private Proof / Item Secret</p>
                  <p className="mt-1 text-slate-700">
                    {claim.privateProof || 'No private proof text submitted.'}
                  </p>
                  {claim.itemId?.identifyingCharacteristics && (
                    <p className="mt-2 pt-2 border-t border-blue-100 text-blue-800">
                      <strong>Finder Note:</strong> {claim.itemId.identifyingCharacteristics}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Admin remarks / reason..."
                  value={remarksMap[claim._id] ?? claim.adminRemarks ?? ''}
                  onChange={(e) =>
                    setRemarksMap((prev) => ({ ...prev, [claim._id]: e.target.value }))
                  }
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleClaimAction(claim._id, 'under_review', false)}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    Mark Under Review
                  </button>
                  <button
                    onClick={() => handleClaimAction(claim._id, 'approved', true)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve &amp; Confirm Handover
                  </button>
                  <button
                    onClick={() => handleClaimAction(claim._id, 'rejected', false)}
                    className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Items */}
      {tab === 'items' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reporter</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it) => (
                <tr key={it._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{it.title}</p>
                    <p className="text-xs text-slate-500">
                      {it.category} &bull; {it.locationName}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        REPORT_TYPE_BADGE[it.reportType]
                      }`}
                    >
                      {it.reportType}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        STATUS_BADGE_MAP[it.status]
                      }`}
                    >
                      {it.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {it.reportedBy?.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {it.status !== 'removed' ? (
                      <button
                        onClick={() => handleModerateItem(it._id, 'removed')}
                        className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        onClick={() => handleModerateItem(it._id, 'active')}
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Users */}
      {tab === 'users' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-xs font-semibold text-slate-700">
                    {u.role}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleToggleUser(u._id)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Categories */}
      {tab === 'categories' && (
        <div className="mt-6 max-w-2xl space-y-5">
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </form>

          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {categories.map((cat) => (
              <div key={cat._id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                  {cat.description && (
                    <p className="text-xs text-slate-500">{cat.description}</p>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat._id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                  title="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
