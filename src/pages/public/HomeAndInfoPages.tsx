import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Clock,
  Flame,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Utensils
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { MenuItem } from '../../types/domain';
import { PublicLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DietIndicator,
  InputField,
  SkeletonBlock
} from '../../components/ui/Primitives';
import {
  DishThumbnail,
  HeroCockpitIllustration,
  WorkflowDiagramSvg
} from '../../components/ui/VisualAssets';

// ============================================================================
// 1. HOME PAGE (Warm Editorial Hero + Conversion Storytelling)
// ============================================================================
export const HomePage: React.FC = () => {
  const { publicSettings, backendConfigured, addToCart, showToast } = useAuth();
  const navigate = useNavigate();
  const [heroMode, setHeroMode] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [heroSearch, setHeroSearch] = useState('');
  const [featuredItems, setFeaturedItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (!backendConfigured) return;
    setLoadingMenu(true);
    apiClient
      .getPublicMenu()
      .then((res) => {
        const featured = res.items.filter((i) => i.is_featured);
        setFeaturedItems((featured.length > 0 ? featured : res.items).slice(0, 6));
      })
      .catch(() => {
        // Storefront renders cleanly even before initial menu seeding
      })
      .finally(() => setLoadingMenu(false));
  }, [backendConfigured]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroSearch.trim()) params.set('q', heroSearch.trim());
    params.set('mode', heroMode);
    navigate(`/menu?${params.toString()}`);
  };

  const faqs = [
    {
      q: 'Why order directly instead of third-party apps?',
      a: 'Ordering directly gives you transparent menu pricing without aggregator markups, instant loyalty points on every delivered order, and real-time kitchen status updates.'
    },
    {
      q: 'How are orders paid securely without extra fees?',
      a: 'You can pay directly via zero-commission UPI (GPay, PhonePe, Paytm, BHIM) with UTR reference verification or choose Cash on Delivery.'
    },
    {
      q: 'How does Cloud Kitchen 360° help kitchen operators?',
      a: 'It unifies online ordering, WhatsApp/Swiggy/Zomato order intake, live Kitchen Display System (KDS), recipe-driven FIFO stock deduction, GRN procurement, GST accounting, and Gemini AI insights on free Google infrastructure.'
    },
    {
      q: 'Can I track my food preparation in real time?',
      a: 'Yes! Visit the Track Order page with your Order Number and last 4 phone digits, or view live kitchen milestones inside your Customer Portal.'
    }
  ];

  return (
    <PublicLayout>
      {/* HERO SECTION (Menuland Warm Cream Backdrop + Cockpit Preview) */}
      <section className="bg-cream-100 border-b border-amber-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge tone="brand">
              <Sparkles className="w-3.5 h-3.5" /> Automated Cloud Kitchen Ecosystem
            </Badge>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
              Fresh Kitchen Meals.{' '}
              <span className="text-brand-600">Automated</span> From Order to GST Ledger.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Order freshly cooked meals directly from our hygienic kitchen with live order tracking and loyalty rewards—powered by a complete 15-module Kitchen Automation OS.
            </p>

            {/* Embedded Menuland-Style Delivery/Pickup Search Card */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-white rounded-2xl p-2 border border-slate-200 shadow-card max-w-xl"
            >
              <div className="flex border-b border-slate-100 mb-2">
                {(['DELIVERY', 'PICKUP'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setHeroMode(m)}
                    className={`flex-1 py-2 text-xs font-bold tracking-wide uppercase border-b-2 transition ${
                      heroMode === m
                        ? 'border-brand-500 text-brand-600'
                        : 'border-transparent text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {m === 'DELIVERY' ? 'Home Delivery' : 'Self Pickup'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder={
                      heroMode === 'DELIVERY'
                        ? 'Search dishes, bowls, combos...'
                        : 'Search dishes for quick pickup...'
                    }
                    className="w-full h-11 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none rounded-xl"
                  />
                </div>
                <Button type="submit" size="md" icon={<ArrowRight className="w-4 h-4" />}>
                  Browse Menu
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-kitchen-600" />
                FSSAI: {publicSettings.fssai_number}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-600" />
                Open {publicSettings.opening_time} – {publicSettings.closing_time}
              </span>
              <Link
                to="/track"
                className="inline-flex items-center gap-1 text-brand-600 hover:underline font-semibold"
              >
                Track an order →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroCockpitIllustration />
          </div>
        </div>
      </section>

      {/* 4 TRUST & HYGIENE PILLARS */}
      <section className="py-10 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            {
              icon: <ChefHat className="w-5 h-5 text-brand-600" />,
              title: 'Standardized Recipes',
              desc: 'Consistent taste, portion control & allergen clarity'
            },
            {
              icon: <ShieldCheck className="w-5 h-5 text-kitchen-600" />,
              title: 'Batch & Expiry Tracked',
              desc: 'FIFO ingredient rotation & daily hygiene SOP checklists'
            },
            {
              icon: <Truck className="w-5 h-5 text-brand-600" />,
              title: 'Live Kitchen & Dispatch',
              desc: 'Automated KOT queue & SLA-monitored fulfilment'
            },
            {
              icon: <Award className="w-5 h-5 text-kitchen-600" />,
              title: 'Direct Loyalty Rewards',
              desc: 'Earn points on every delivered direct order'
            }
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="p-4 rounded-2xl bg-slate-50/70 border border-slate-100 flex items-start gap-3"
            >
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 shrink-0">
                {pillar.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{pillar.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{pillar.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED LIVE MENU ITEMS */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <Badge tone="green">Live From Our Kitchen</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                Popular Menu Selections
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Prepared fresh to order with transparent pricing and instant cart checkout.
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate('/menu')}>
              View Full Menu →
            </Button>
          </div>

          {loadingMenu ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <SkeletonBlock key={i} className="h-72" />
              ))}
            </div>
          ) : featuredItems.length === 0 ? (
            <Card className="text-center py-10 bg-cream-50 border-amber-200/60">
              <Utensils className="w-8 h-8 text-brand-500 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-900">
                Menu Catalog Ready for Configuration
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto mt-1">
                No live dishes have been published in the connected Google Sheet yet. Kitchen Managers can add dishes and recipes from the ERP Portal.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Button size="sm" onClick={() => navigate('/menu')}>
                  Open Menu Workspace
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate('/login')}>
                  Staff Sign In
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredItems.map((item) => (
                <Card
                  key={item.item_id}
                  padding="none"
                  className="overflow-hidden flex flex-col hover:shadow-card transition-shadow"
                >
                  <Link to={`/menu/${item.item_id}`} className="block relative">
                    <DishThumbnail
                      imageUrl={item.image_url}
                      name={item.name}
                      category={item.category}
                      dietType={item.diet_type}
                      className="h-44 w-full"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-semibold text-slate-700 border border-slate-200/70">
                      {item.category}
                    </span>
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <DietIndicator dietType={item.diet_type} />
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {item.prep_time_mins}m
                        </span>
                      </div>
                      <Link
                        to={`/menu/${item.item_id}`}
                        className="mt-1.5 block text-base font-bold text-slate-900 hover:text-brand-600"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {item.description || 'Prepared fresh with standardized kitchen recipe.'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-base font-extrabold text-slate-900 tabular-nums">
                        {formatInr(item.selling_price)}
                      </span>
                      <Button
                        size="sm"
                        variant="kitchen"
                        onClick={() => {
                          addToCart(item, 1, []);
                          showToast('success', 'Added to Cart', item.name);
                        }}
                      >
                        Add to Dish
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* END-TO-END AUTOMATION WORKFLOW */}
      <section className="py-14 bg-canvas border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <Badge tone="brand">Zero-Leakage Operations</Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              How Every Order Flows Automatically
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              From diner checkout to FIFO batch deduction, supplier GRN costing, and GST reconciliation—every step updates one authoritative Google Sheet database.
            </p>
          </div>
          <WorkflowDiagramSvg />
        </div>
      </section>

      {/* 15-MODULE SYSTEM OVERVIEW */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Complete 15-Module Cloud Kitchen Ecosystem
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Built natively on free Google Apps Script, Sheets, Drive, Gmail, Calendar &amp; Gemini.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Flame className="w-5 h-5 text-brand-600" />,
                title: 'Omnichannel Orders & Live KDS',
                points: [
                  'Direct Web Menu + WhatsApp structured ordering',
                  'Swiggy & Zomato Gmail parser + CSV importer',
                  'Live KDS board with prep timers & remake tracking',
                  'Rider assignment & delayed-order SLA alerts'
                ]
              },
              {
                icon: <Package className="w-5 h-5 text-kitchen-600" />,
                title: 'Recipes, FIFO Stock & Procurement',
                points: [
                  'Ingredient-level BOMs with yield & food cost %',
                  'Automatic FIFO batch deduction & expiry warnings',
                  'Supplier price comparison & Owner-approved POs',
                  'GRN weighted-avg costing & physical reconciliation'
                ]
              },
              {
                icon: <Sparkles className="w-5 h-5 text-brand-600" />,
                title: 'GST Finance, Workforce, CRM & AI',
                points: [
                  'Daily cash/UPI/aggregator close & P&L statements',
                  'Shift scheduling (Calendar sync) & attendance',
                  'RFM segments, loyalty points, coupons & referrals',
                  'Owner Mobile Control Centre & Gemini AI Assistant'
                ]
              }
            ].map((block) => (
              <Card key={block.title} className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                  {block.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900">{block.title}</h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  {block.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-kitchen-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* VERIFIED CUSTOMER FEEDBACK PLACEHOLDER (No Fake Testimonials) */}
      <section className="py-12 bg-cream-50 border-y border-amber-200/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <Badge tone="neutral">Verified Reviews Policy</Badge>
          <h2 className="font-display text-2xl font-extrabold text-slate-900">
            Genuine Customer Feedback Only
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            We never publish fabricated testimonials or synthetic ratings. Verified reviews submitted by authenticated customers after delivered orders appear directly on dish detail pages.
          </p>
        </div>
      </section>

      {/* FAQS */}
      <section className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {faqs.map((f, idx) => (
              <div
                key={f.q}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold text-slate-900 hover:bg-slate-50"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CONVERSION CTA */}
      <section className="py-14 bg-obsidian-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              Ready to Order Fresh or Run Your Kitchen?
            </h2>
            <p className="text-sm text-slate-300">
              Browse today&apos;s live kitchen menu or sign in to access your customer &amp; operations portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => navigate('/menu')}>
              Order Direct Now
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/catering')}>
              Corporate Catering
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ============================================================================
// 2. HOW IT WORKS PAGE
// ============================================================================
export const HowItWorksPage: React.FC = () => (
  <PublicLayout>
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <Badge tone="brand">Architecture &amp; Journey</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
          How Cloud Kitchen 360° Works
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Designed for both effortless diner ordering and automated zero-leakage kitchen operations.
        </p>
      </div>

      <WorkflowDiagramSvg />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-brand-500" /> For Diners &amp; Corporate Buyers
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
            <li>Browse live dishes filtered by Veg, Non-Veg, Vegan, or Jain preferences.</li>
            <li>Apply promo codes or redeem loyalty points at checkout.</li>
            <li>Pay zero-fee via UPI QR/Deep-Link, Cash on Delivery, or structured WhatsApp checkout.</li>
            <li>Track live preparation &amp; dispatch status and download GST invoices anytime.</li>
          </ol>
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-kitchen-600" /> For Kitchen Teams &amp; Owners
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
            <li>Orders across Web, WhatsApp, and Swiggy/Zomato converge into one KDS queue.</li>
            <li>Starting preparation deterministically deducts FIFO ingredient batches via Recipes.</li>
            <li>Low stock drafts Purchase Requisitions; Owner approves POs in 1 tap on mobile.</li>
            <li>GRNs update weighted average ingredient costs and recalculate dish margins automatically.</li>
          </ol>
        </Card>
      </div>
    </div>
  </PublicLayout>
);

// ============================================================================
// 3. ABOUT PAGE
// ============================================================================
export const AboutPage: React.FC = () => {
  const { publicSettings } = useAuth();
  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3">
          <Badge tone="green">Hygiene &amp; Process Transparency</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
            About {publicSettings.business_name}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {publicSettings.tagline}. Our kitchen operates on strict standardized recipes, digital opening/closing hygiene checklists, and FIFO batch expiry tracking so every meal leaves our pass fresh and traceable.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase">FSSAI Registration</p>
            <p className="text-base font-bold text-slate-900 mt-1">{publicSettings.fssai_number}</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase">Kitchen Hours</p>
            <p className="text-base font-bold text-slate-900 mt-1">
              {publicSettings.opening_time} – {publicSettings.closing_time}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-semibold text-slate-500 uppercase">Support Contact</p>
            <p className="text-base font-bold text-slate-900 mt-1 truncate">
              {publicSettings.support_email || publicSettings.whatsapp_order_phone || 'Configured in Admin'}
            </p>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
};

// ============================================================================
// 4. BULK & CORPORATE CATERING LEAD PAGE
// ============================================================================
export const CateringPage: React.FC = () => {
  const { showToast } = useAuth();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [headcount, setHeadcount] = useState('25');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.submitPublicLead({
        type: 'CATERING_LEAD',
        contact_info: `${name} | ${contact}`,
        subject: `Bulk/Catering Request (~${headcount} meals)`,
        message: notes
      });
      setSubmittedId(res.ticket_id);
      showToast('success', 'Enquiry Received', 'Our kitchen manager will reach out shortly.');
      setName('');
      setContact('');
      setNotes('');
    } catch (err) {
      showToast('error', 'Submission Failed', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div>
          <Badge tone="brand">Corporate &amp; Event Meal Boxes</Badge>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 mt-2">
            Bulk &amp; Subscription Catering
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Planning office lunches, team events, or daily PG/hostel meal subscriptions? Submit your requirements directly to our CRM desk.
          </p>
        </div>

        <Card>
          {submittedId ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-kitchen-600 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900">Enquiry Logged ({submittedId})</h2>
              <p className="text-sm text-slate-600">
                Your catering enquiry has been saved in our CRM queue for priority follow-up.
              </p>
              <Button variant="outline" onClick={() => setSubmittedId('')}>
                Submit Another Request
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Contact Name / Company"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Acme Tech Pvt Ltd"
                />
                <InputField
                  label="Phone or Email"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="10-digit phone or email"
                />
              </div>
              <InputField
                label="Estimated Meal Count / Frequency"
                type="number"
                min={5}
                required
                value={headcount}
                onChange={(e) => setHeadcount(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Menu Preferences, Delivery Location &amp; Date
                </label>
                <textarea
                  required
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share dietary requirements (Veg/Non-Veg), delivery address, and preferred date/time..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500"
                />
              </div>
              <Button type="submit" loading={submitting} size="lg">
                Request Custom Quote
              </Button>
            </form>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
};

// ============================================================================
// 5. PUBLIC ORDER TRACKER
// ============================================================================
export const TrackOrderPage: React.FC = () => {
  const { showToast } = useAuth();
  const [orderNumber, setOrderNumber] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    order_number: string;
    order_status: string;
    delivery_type: string;
    payment_method: string;
    payment_status: string;
    total_amount: number;
    created_at: string;
    delivered_at: string;
    items_summary: Array<{ name: string; qty: number }>;
  } | null>(null);

  const steps = ['CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED', 'DELIVERED'];

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.trackOrderPublic({
        order_number: orderNumber,
        phone_last4: phoneLast4
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      showToast('error', 'Order Lookup Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="text-center space-y-2">
          <Badge tone="brand">Live Kitchen Tracker</Badge>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Track Your Order
          </h1>
          <p className="text-sm text-slate-600">
            Enter your Order Number and the last 4 digits of your phone number for privacy-verified live status.
          </p>
        </div>

        <Card>
          <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <InputField
              label="Order Number"
              required
              placeholder="CK-261213-A1B2"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
            <InputField
              label="Phone Last 4 Digits"
              required
              maxLength={4}
              placeholder="1234"
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value)}
            />
            <Button type="submit" loading={loading} icon={<MapPin className="w-4 h-4" />}>
              Track Now
            </Button>
          </form>
        </Card>

        {result && (
          <Card className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Order {result.order_number}</p>
                <h2 className="text-xl font-extrabold text-slate-900">{result.order_status}</h2>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatInr(result.total_amount)}
                </p>
                <p className="text-xs text-slate-500">
                  {result.payment_method} ({result.payment_status})
                </p>
              </div>
            </div>

            {result.order_status === 'CANCELLED' ? (
              <Badge tone="red">This order has been cancelled.</Badge>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {steps.map((st, idx) => {
                  const activeIdx = steps.indexOf(result.order_status);
                  const done = activeIdx >= idx;
                  return (
                    <div key={st} className="text-center space-y-1.5">
                      <div
                        className={`h-2 rounded-full ${
                          done ? 'bg-kitchen-600' : 'bg-slate-200'
                        }`}
                      />
                      <p
                        className={`text-[10px] font-bold ${
                          done ? 'text-kitchen-700' : 'text-slate-400'
                        }`}
                      >
                        {st}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-slate-500">Items</p>
              {result.items_summary.map((it, idx) => (
                <div key={idx} className="flex justify-between text-sm text-slate-700">
                  <span>
                    {it.qty} × {it.name}
                  </span>
                </div>
              ))}
              <p className="text-xs text-slate-400 pt-2">
                Placed: {formatDateTime(result.created_at)}
              </p>
            </div>
          </Card>
        )}
      </div>
    </PublicLayout>
  );
};

// ============================================================================
// 6. FAQ & CONTACT PAGE
// ============================================================================
export const FaqAndContactPage: React.FC<{ mode?: 'faq' | 'contact' }> = ({ mode = 'contact' }) => {
  const { showToast, publicSettings } = useAuth();
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.submitPublicLead({
        type: 'SUPPORT',
        contact_info: contactInfo,
        subject,
        message
      });
      showToast('success', 'Support Ticket Created', 'We will respond via email or phone.');
      setContactInfo('');
      setSubject('');
      setMessage('');
    } catch (err) {
      showToast('error', 'Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <Badge tone="brand">{mode === 'faq' ? 'Help Centre' : 'Contact & Support'}</Badge>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 mt-2">
            {mode === 'faq' ? 'Frequently Asked Questions' : 'Get in Touch With Our Kitchen'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Support Email: {publicSettings.support_email || 'Configured in Admin Settings'} • Hours:{' '}
            {publicSettings.opening_time} – {publicSettings.closing_time}
          </p>
        </div>

        <Card>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Send a Message</h2>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="Your Email or Phone"
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
              />
              <InputField
                label="Subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Message</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500"
              />
            </div>
            <Button type="submit" loading={busy}>
              Submit Support Request
            </Button>
          </form>
        </Card>
      </div>
    </PublicLayout>
  );
};

// ============================================================================
// 7. LEGAL PAGES (Terms & Privacy)
// ============================================================================
export const LegalPage: React.FC<{ doc: 'terms' | 'privacy' }> = ({ doc }) => {
  const { publicSettings } = useAuth();
  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-display text-3xl font-extrabold text-slate-900">
          {doc === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}
        </h1>
        <Card className="space-y-4 text-sm text-slate-600 leading-relaxed">
          {doc === 'terms' ? (
            <>
              <p>
                Orders placed through {publicSettings.business_name} are prepared fresh upon confirmation. Menu prices exclude applicable GST unless stated otherwise; itemized GST is transparently calculated at checkout.
              </p>
              <p>
                Customers with severe food allergies should review dish descriptions or contact the kitchen prior to ordering. Refunds on cancelled paid orders are logged deterministically in the kitchen financial ledger.
              </p>
            </>
          ) : (
            <>
              <p>
                {publicSettings.business_name} collects only necessary order, contact, and delivery address information inside the kitchen&apos;s private Google Workspace Sheets database to fulfill orders, issue GST receipts, and manage loyalty rewards.
              </p>
              <p>
                Account passwords are stored strictly as salted cryptographic hashes. When AI operational summaries are generated via Gemini, only aggregated non-PII kitchen KPIs are shared—customer emails, phone numbers, and addresses are never transmitted to AI models.
              </p>
            </>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
};
