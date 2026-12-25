import { Link } from 'react-router-dom';
import { Compass, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-slate-900">CampusFind</span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-500 leading-relaxed">
              A centralized campus lost and found platform built to replace scattered notice boards
              and chat groups with transparent matching and verified ownership claims.
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              VTU 3rd Semester Community Project (1BCP308) — CSE Department
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/browse" className="hover:text-slate-900">
                  Browse All Items
                </Link>
              </li>
              <li>
                <Link to="/report-lost" className="hover:text-slate-900">
                  Report Lost Item
                </Link>
              </li>
              <li>
                <Link to="/report-found" className="hover:text-slate-900">
                  Report Found Item
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-slate-900">
                  User Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account &amp; Safety
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-slate-900">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-slate-900">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-slate-900">
                  Account Recovery
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} CampusFind — Smart Lost &amp; Found Management System.</p>
          <p>Privacy-first ownership verification powered by rule-based matching.</p>
        </div>
      </div>
    </footer>
  );
}
