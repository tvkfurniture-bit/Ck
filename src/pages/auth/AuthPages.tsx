import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { ROLE_DEFAULT_HOME } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { BackendSetupModal, PublicLayout } from '../../components/layout/Layouts';
import { Badge, Button, Card, InputField } from '../../components/ui/Primitives';
import { BrandMark } from '../../components/ui/VisualAssets';

// ============================================================================
// 1. UNIFIED LOGIN PAGE (Customer & Staff/Admin)
// ============================================================================
export const LoginPage: React.FC<{ adminMode?: boolean }> = ({ adminMode = false }) => {
  const { loginUser, showToast, backendConfigured, hasOwner } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const loggedUser = await loginUser(email, password);
      showToast('success', `Welcome back, ${loggedUser.name}`);
      const redirectTo = searchParams.get('redirect');
      if (redirectTo && redirectTo.startsWith('/')) {
        navigate(redirectTo);
      } else {
        navigate(ROLE_DEFAULT_HOME[loggedUser.role] || '/');
      }
    } catch (err) {
      showToast('error', 'Sign In Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] bg-cream-50 py-10 px-4 flex items-center justify-center">
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          {/* Left Story Panel */}
          <div className="md:col-span-5 rounded-3xl bg-obsidian-900 text-white p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display font-bold text-base">Cloud Kitchen 360°</span>
              </div>
              <Badge tone="brand">
                {adminMode ? 'Operations & Admin Access' : 'Unified Portal'}
              </Badge>
              <h1 className="font-display text-2xl font-extrabold leading-snug">
                {adminMode
                  ? 'Kitchen & Business Command Centre'
                  : 'Sign In to Order, Track & Manage'}
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Role-based authentication automatically routes diners to their Loyalty &amp; Order Portal and kitchen staff to KDS, Inventory, Finance, or Owner Mobile Centre.
              </p>
            </div>
            <div className="space-y-2.5 text-xs text-slate-300 border-t border-slate-800 pt-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Salted SHA-256 credentials &amp; backend RBAC</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-brand-400 shrink-0" />
                <span>Brute-force lockout &amp; session audit logs</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <Card className="md:col-span-7 flex flex-col justify-center" padding="lg">
            <div className="space-y-1 mb-6">
              <h2 className="text-xl font-extrabold text-slate-900">
                {adminMode ? 'Staff / Admin Sign In' : 'Sign In'}
              </h2>
              <p className="text-xs text-slate-500">
                Enter your registered email and password to continue.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <InputField
                label="Email Address"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <InputField
                label="Password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                disabled={!backendConfigured}
              >
                Sign In
              </Button>
            </form>

            {(!backendConfigured || hasOwner === false) && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                <span>
                  {!backendConfigured
                    ? 'Backend URL not configured yet.'
                    : 'First-run Owner setup pending.'}
                </span>
                <Button size="sm" variant="outline" onClick={() => setSetupOpen(true)}>
                  Open Setup
                </Button>
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>New customer?</span>
              <Link to="/register" className="font-bold text-brand-600 hover:underline">
                Create a free customer account →
              </Link>
            </div>
          </Card>
        </div>
      </div>
      <BackendSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </PublicLayout>
  );
};

// ============================================================================
// 2. CUSTOMER REGISTRATION PAGE (With Referral & Birthday Rewards)
// ============================================================================
export const RegisterPage: React.FC = () => {
  const { registerUser, showToast, backendConfigured } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [dob, setDob] = useState('');
  const [referredBy, setReferredBy] = useState(
    (searchParams.get('ref') || '').toUpperCase()
  );
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await registerUser({
        name,
        email,
        phone,
        password,
        dob,
        referred_by: referredBy
      });
      showToast('success', 'Account Created!', 'Welcome to Cloud Kitchen 360° Loyalty.');
      navigate('/menu');
    } catch (err) {
      showToast('error', 'Registration Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] bg-cream-50 py-10 px-4 flex items-center justify-center">
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <Badge tone="neutral">Customer Rewards</Badge>
              <h1 className="font-display text-2xl font-extrabold leading-snug">
                Join &amp; Earn on Every Direct Order
              </h1>
              <ul className="space-y-2.5 text-xs text-orange-50">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Earn 5 loyalty points per ₹100 spent (1 pt = ₹1 value)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Automatic 15% birthday treat coupon emailed on your birthday</span>
                </li>
                <li className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Share your referral link and earn 50 bonus points per friend</span>
                </li>
              </ul>
            </div>
            <p className="text-[11px] text-orange-100">
              Already registered?{' '}
              <Link to="/login" className="underline font-bold text-white">
                Sign in here
              </Link>
            </p>
          </div>

          <Card className="md:col-span-7" padding="lg">
            <h2 className="text-xl font-extrabold text-slate-900 mb-1">
              Create Customer Account
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Zero spam. Track orders, save delivery addresses, and download GST receipts.
            </p>

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Full Name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <InputField
                  label="Phone Number"
                  required
                  placeholder="10-digit mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <InputField
                label="Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField
                  label="Password (min 8 chars)"
                  type="password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <InputField
                  label="Date of Birth (optional)"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  hint="Unlocks automated birthday coupon"
                />
              </div>
              <InputField
                label="Referral Code (optional)"
                placeholder="e.g. CK8A2F1C"
                value={referredBy}
                onChange={(e) => setReferredBy(e.target.value.toUpperCase())}
              />
              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                disabled={!backendConfigured}
                icon={<UserPlus className="w-4 h-4" />}
              >
                Create Account &amp; Start Ordering
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
};
