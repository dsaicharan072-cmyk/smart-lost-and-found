import { Link } from 'react-router-dom';
import { MapPin, Calendar, Tag, ArrowRight, Package } from 'lucide-react';
import { resolveImageUrl } from '../services/api';
import { formatDate, REPORT_TYPE_BADGE, STATUS_BADGE_MAP } from '../utils/formatters';

export default function ItemCard({ item }) {
  const imageUrl = resolveImageUrl(item.image);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200">
      <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400 bg-slate-50">
            <Package className="h-9 w-9 stroke-[1.5]" />
            <span className="mt-1.5 text-xs font-medium text-slate-400">{item.category}</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize backdrop-blur-xs bg-white/95 ${
              REPORT_TYPE_BADGE[item.reportType] || ''
            }`}
          >
            {item.reportType}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize bg-white/95 ${
              STATUS_BADGE_MAP[item.status] || ''
            }`}
          >
            {item.status}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
          <Tag className="h-3.5 w-3.5" />
          <span>{item.category}</span>
        </div>

        <h3 className="mt-1.5 text-base font-semibold text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
          {item.title}
        </h3>

        <p className="mt-1 text-sm text-slate-500 line-clamp-2 flex-1">{item.description}</p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{item.locationName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>{formatDate(item.dateOfIncident)}</span>
          </div>
        </div>

        <Link
          to={`/items/${item._id}`}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 transition-colors"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
