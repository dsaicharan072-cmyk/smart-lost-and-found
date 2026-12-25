import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  GitCompare,
  FilePlus2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import ItemCard from '../components/ItemCard';
import SkeletonCard from '../components/SkeletonCard';
import EmptyState from '../components/EmptyState';

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLandingData = async () => {
      try {
        const [itemsRes, statsRes] = await Promise.all([
          api.get('/items?limit=6&sort=newest'),
          api.get('/items/stats'),
        ]);
        setRecentItems(itemsRes.data.items || []);
        setStats(statsRes.data.stats || null);
      } catch {
        // Keep graceful fallback
      } finally {
        setLoading(false);
      }
    };
    loadLandingData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-semibold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Centralized Campus Lost &amp; Found Platform
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Lost Something? Let&apos;s Help You Find It.
            </h1>

            <p className="mt-5 text-base text-slate-600 sm:text-lg leading-relaxed">
              Stop searching through scattered WhatsApp groups and notice boards. Report lost or
              found belongings in seconds, review transparent rule-based matches, and verify
              ownership securely.
            </p>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="mt-8 mx-auto max-w-xl">
              <div className="flex items-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                <Search className="ml-3 h-5 w-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search backpacks, ID cards, earbuds, keys..."
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition-colors shrink-0"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Primary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/report-lost"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
              >
                Report Lost Item
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/report-found"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                Report Found Item
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Section */}
      <section className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4 text-center">
            <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
              <p className="text-3xl font-bold tracking-tight">
                {stats ? stats.totalReports : '—'}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-300">
                Total Reports
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
              <p className="text-3xl font-bold tracking-tight text-amber-400">
                {stats ? stats.totalLost : '—'}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-300">
                Lost Items
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
              <p className="text-3xl font-bold tracking-tight text-blue-400">
                {stats ? stats.totalFound : '—'}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-300">
                Found Items
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 p-5 border border-white/10">
              <p className="text-3xl font-bold tracking-tight text-emerald-400">
                {stats ? stats.returnedItems : '—'}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-300">
                Items Returned
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Recently Reported Items
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest lost and found reports across campus locations.
            </p>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all reports
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <EmptyState
            title="No reports yet"
            description="Be the first to report a lost or found item on campus."
            actionLabel="Report an Item"
            actionTo="/report-lost"
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How CampusFind Works
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              A structured, privacy-safe workflow from report to verified handover.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                1. Submit a Detailed Report
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Log lost or found belongings with category, campus location pin, date, and optional
                photos. Sensitive details on found items stay hidden from public view.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                <GitCompare className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                2. Review Rule-Based Matches
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Our transparent weighted matching engine compares category, item title, keywords,
                location, and date proximity to surface likely matches.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                3. Verify Ownership &amp; Recover
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Submit private proof of ownership. Campus administrators verify claims before
                approving handover and marking items as Returned.
              </p>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Role-based access control &amp; private claim evidence protection built in.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
