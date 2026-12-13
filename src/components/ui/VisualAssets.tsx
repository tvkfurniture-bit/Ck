import React, { useState } from 'react';
import {
  ChefHat,
  Clock,
  Layers,
  Receipt,
  Sparkles,
  TrendingUp,
  Truck,
  UtensilsCrossed
} from 'lucide-react';
import { formatInr } from '../../config/appConfig';
import type { DietType } from '../../types/domain';

// ============================================================================
// BRAND EMBLEM
// ============================================================================
export const BrandMark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dims = size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl';
  return (
    <div
      className={`${dims} bg-gradient-to-br from-brand-500 to-brand-600 text-white flex items-center justify-center shadow-pill shrink-0`}
      aria-hidden="true"
    >
      <UtensilsCrossed className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
    </div>
  );
};

// ============================================================================
// APPETIZING DISH VISUAL (Uses Drive Photo if set, else crisp culinary vector)
// ============================================================================
export const DishThumbnail: React.FC<{
  imageUrl?: string;
  name: string;
  category?: string;
  dietType?: DietType;
  className?: string;
}> = ({ imageUrl, name, category = '', dietType = 'VEG', className = 'h-40 w-full' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`object-cover bg-cream-100 ${className}`}
      />
    );
  }

  const catLower = category.toLowerCase();
  const isBeverage = catLower.includes('drink') || catLower.includes('juice') || catLower.includes('beverage');
  const isBowl = catLower.includes('bowl') || catLower.includes('rice') || catLower.includes('biryani') || catLower.includes('soup');
  const bgTone =
    dietType === 'NONVEG'
      ? 'from-orange-50 via-amber-50 to-rose-50'
      : 'from-cream-100 via-amber-50/70 to-emerald-50/60';

  return (
    <div
      className={`bg-gradient-to-br ${bgTone} flex items-center justify-center relative overflow-hidden ${className}`}
      role="img"
      aria-label={`${name} dish preview`}
    >
      <svg viewBox="0 0 180 120" className="w-full h-full max-w-[190px] p-2">
        {/* Tablecloth accent circle */}
        <circle cx="90" cy="60" r="46" fill="#FFFFFF" opacity="0.85" />
        <circle cx="90" cy="60" r="40" fill="none" stroke="#FDBA74" strokeWidth="1.5" strokeDasharray="4 4" />
        {isBeverage ? (
          <g>
            <rect x="70" y="30" width="40" height="58" rx="8" fill="#FB923C" opacity="0.2" stroke="#EA580C" strokeWidth="2.5" />
            <rect x="74" y="42" width="32" height="42" rx="5" fill="#F97316" opacity="0.75" />
            <path d="M98 22 L92 48" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
            <circle cx="84" cy="56" r="4" fill="#FEF3C7" />
            <circle cx="95" cy="68" r="3" fill="#FEF3C7" />
          </g>
        ) : isBowl ? (
          <g>
            <path d="M48 60 C48 86, 132 86, 132 60 Z" fill="#F97316" opacity="0.9" />
            <ellipse cx="90" cy="58" rx="42" ry="12" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2" />
            <circle cx="78" cy="56" r="6" fill="#F59E0B" />
            <circle cx="94" cy="54" r="7" fill="#10B981" />
            <circle cx="105" cy="59" r="5" fill="#DC2626" />
          </g>
        ) : (
          <g>
            {/* Gourmet plated dish */}
            <circle cx="90" cy="60" r="32" fill="#FFFBF5" stroke="#E2E8F0" strokeWidth="2" />
            <circle cx="84" cy="58" r="14" fill="#EA580C" opacity="0.88" />
            <circle cx="102" cy="64" r="10" fill="#10B981" opacity="0.85" />
            <circle cx="94" cy="48" r="7" fill="#FBBF24" opacity="0.95" />
            <path d="M76 58 Q84 50 92 58" stroke="#FFF7ED" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

// ============================================================================
// HOMEPAGE HERO COCKPIT MOCKUP (Product Preview — Labelled UI Preview)
// ============================================================================
export const HeroCockpitIllustration: React.FC = () => (
  <div className="relative rounded-3xl bg-white border border-slate-200/90 shadow-2xl p-3 sm:p-4 overflow-hidden">
    {/* Browser chrome bar */}
    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 mb-3">
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        <span className="ml-2 text-[11px] font-medium text-slate-400">
          Interface Preview — Unified Kitchen OS
        </span>
      </div>
      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        15 Modules Connected
      </span>
    </div>

    {/* 3-pane Chili/D.CC inspired layout preview */}
    <div className="grid grid-cols-12 gap-3 text-left">
      {/* Mini sidebar */}
      <div className="hidden sm:flex sm:col-span-3 flex-col gap-1.5 bg-slate-50 rounded-2xl p-2.5 border border-slate-100">
        <div className="px-2.5 py-2 rounded-xl bg-brand-500 text-white text-[11px] font-semibold flex items-center gap-1.5">
          <UtensilsCrossed className="w-3.5 h-3.5" /> Menu &amp; POS
        </div>
        <div className="px-2.5 py-1.5 rounded-xl text-slate-600 text-[11px] font-medium flex items-center gap-1.5">
          <ChefHat className="w-3.5 h-3.5 text-kitchen-600" /> Live KDS
        </div>
        <div className="px-2.5 py-1.5 rounded-xl text-slate-600 text-[11px] font-medium flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-slate-400" /> FIFO Stock
        </div>
        <div className="px-2.5 py-1.5 rounded-xl text-slate-600 text-[11px] font-medium flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-slate-400" /> Dispatch
        </div>
        <div className="px-2.5 py-1.5 rounded-xl text-slate-600 text-[11px] font-medium flex items-center gap-1.5">
          <Receipt className="w-3.5 h-3.5 text-slate-400" /> GST &amp; P&amp;L
        </div>
        <div className="mt-auto pt-2 border-t border-slate-200/70">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <Sparkles className="w-3 h-3 text-brand-500" /> Gemini AI Ready
          </div>
        </div>
      </div>

      {/* Center Menu + KDS preview cards */}
      <div className="col-span-12 sm:col-span-5 space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-2">
            <div className="h-14 rounded-lg bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center mb-1.5">
              <UtensilsCrossed className="w-5 h-5 text-brand-600" />
            </div>
            <p className="text-[11px] font-semibold text-slate-800 truncate">Digital Menu</p>
            <p className="text-[10px] text-emerald-700 font-medium">Auto Recipe BOM</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2">
            <div className="h-14 rounded-lg bg-obsidian-900 flex items-center justify-center mb-1.5 text-emerald-400">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-semibold text-slate-800 truncate">KOT &amp; KDS</p>
            <p className="text-[10px] text-slate-500">Live SLA Timers</p>
          </div>
        </div>
        {/* Bottom KOT strip like Chili POS */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center justify-center">
              K1
            </span>
            <div>
              <p className="text-[10px] font-semibold text-slate-800">Auto KOT Queue</p>
              <p className="text-[9px] text-slate-500">Web • WA • Swiggy • Zomato</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-kitchen-100 text-kitchen-700">
            FIFO Sync
          </span>
        </div>
      </div>

      {/* Right Summary / Margin rail */}
      <div className="col-span-12 sm:col-span-4 rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex flex-col justify-between space-y-2.5">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-800">Automation Flow</span>
            <TrendingUp className="w-3.5 h-3.5 text-kitchen-600" />
          </div>
          <div className="mt-2 space-y-1.5">
            {['1. Order Confirmed', '2. KOT & FIFO Deduct', '3. Dispatch & GST'].map((step) => (
              <div
                key={step}
                className="bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/70 text-[10px] font-medium text-slate-700"
              >
                {step}
              </div>
            ))}
          </div>
        </div>
        <div className="h-8 rounded-xl bg-brand-500 text-white text-[11px] font-semibold flex items-center justify-center">
          Zero Paid Infra
        </div>
      </div>
    </div>
  </div>
);

// ============================================================================
// END-TO-END WORKFLOW ILLUSTRATION
// ============================================================================
export const WorkflowDiagramSvg: React.FC = () => (
  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
    {[
      { step: '01', title: 'Omnichannel Order', sub: 'Web, WA, Swiggy, Zomato', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
      { step: '02', title: 'Auto KOT & KDS', sub: 'Priority & SLA timers', tone: 'bg-slate-900 text-white border-slate-800' },
      { step: '03', title: 'FIFO Stock Deduct', sub: 'Recipe BOM & batches', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
      { step: '04', title: 'GRN & Payables', sub: 'Auto PRs & PO approval', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
      { step: '05', title: 'GST P&L & AI', sub: 'Daily close & insights', tone: 'bg-sky-50 text-sky-800 border-sky-200' }
    ].map((node, idx) => (
      <div
        key={node.step}
        className={`rounded-2xl border p-4 relative flex flex-col justify-between ${node.tone}`}
      >
        <span className="text-[11px] font-bold opacity-75">STEP {node.step}</span>
        <div className="mt-3">
          <p className="text-sm font-bold leading-snug">{node.title}</p>
          <p className="text-xs opacity-80 mt-1">{node.sub}</p>
        </div>
        {idx < 4 && (
          <span className="hidden sm:block absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border border-slate-200 text-slate-500 text-xs font-bold flex items-center justify-center z-10 shadow-sm">
            →
          </span>
        )}
      </div>
    ))}
  </div>
);

// ============================================================================
// RESPONSIVE SVG CHARTS (BI Analytics & Owner Control Centre)
// ============================================================================
export const RevenueTrendChart: React.FC<{
  data: Array<{ date: string; revenue: number; wastage: number; orders: number }>;
}> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data || data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
        No trend data recorded yet.
      </div>
    );
  }

  const maxRev = Math.max(100, ...data.map((d) => d.revenue));
  const width = 640;
  const height = 210;
  const padX = 28;
  const padY = 22;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const points = data.map((d, idx) => {
    const x = padX + (data.length === 1 ? chartW / 2 : (idx / (data.length - 1)) * chartW);
    const y = padY + chartH - (d.revenue / maxRev) * chartH;
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `M ${points[0].x},${padY + chartH} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(' L ')} L ${points[points.length - 1].x},${padY + chartH} Z`
      : '';

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="space-y-2">
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
          <span className="font-semibold text-slate-700">{activePoint.date}</span>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-brand-600 font-bold">
              Sales: {formatInr(activePoint.revenue)}
            </span>
            <span className="text-slate-600">Orders: {activePoint.orders}</span>
            <span className="text-rose-600">Wastage: {formatInr(activePoint.wastage)}</span>
          </div>
        </div>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 overflow-visible">
        <defs>
          <linearGradient id="ckRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {/* Horizontal reference lines */}
        {[0, 0.5, 1].map((frac) => {
          const y = padY + chartH * (1 - frac);
          return (
            <line
              key={frac}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="4 4"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill="url(#ckRevGrad)" />}
        {polyline && (
          <polyline
            fill="none"
            stroke="#F97316"
            strokeWidth="2.75"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}
        {points.map((p, idx) => (
          <g
            key={p.date}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === idx ? 5.5 : 3}
              fill={hoverIdx === idx ? '#EA580C' : '#FFFFFF'}
              stroke="#F97316"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const PeakHourBarChart: React.FC<{
  hours: Array<{ hour: number; label: string; orders: number; revenue: number }>;
}> = ({ hours }) => {
  const visible = hours.filter((h) => h.hour >= 8 && h.hour <= 23);
  const maxOrders = Math.max(1, ...visible.map((h) => h.orders));

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1.5 h-40 pt-4">
        {visible.map((h) => {
          const pct = Math.max(6, Math.round((h.orders / maxOrders) * 100));
          return (
            <div
              key={h.hour}
              className="flex-1 flex flex-col items-center justify-end h-full group"
              title={`${h.label}: ${h.orders} orders (${formatInr(h.revenue)})`}
            >
              <div className="w-full flex items-end justify-center h-full">
                <div
                  className="w-full max-w-[24px] rounded-t-lg bg-brand-400 group-hover:bg-brand-600 transition-all"
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="mt-1.5 text-[10px] text-slate-400 tabular-nums">
                {h.hour % 2 === 0 ? h.hour : ''}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-500 text-center">
        Kitchen Demand by Hour (08:00 – 23:00)
      </p>
    </div>
  );
};
