export const ITEM_CATEGORIES = [
  'Electronics',
  'Bags',
  'Documents',
  'Clothing',
  'Accessories',
  'Keys',
  'Books',
  'Jewellery',
  'Sports Equipment',
  'Other',
];

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const STATUS_BADGE_MAP = {
  active: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20',
  claimed: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  returned: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  archived: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
  removed: 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  under_review: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20',
  approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  rejected: 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
};

export const REPORT_TYPE_BADGE = {
  lost: 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
  found: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
};
