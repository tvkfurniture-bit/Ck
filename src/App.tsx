import React from 'react';
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { APP_ROUTE_ROLES, ROLE_DEFAULT_HOME } from './config/appConfig';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { UserRole } from './types/domain';
import { Button, SkeletonBlock, ToastViewport } from './components/ui/Primitives';
import { PublicLayout } from './components/layout/Layouts';

import {
  AboutPage,
  CateringPage,
  FaqAndContactPage,
  HomePage,
  HowItWorksPage,
  LegalPage,
  TrackOrderPage
} from './pages/public/HomeAndInfoPages';
import { MenuItemDetailPage, MenuPage } from './pages/public/MenuAndCheckoutPages';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import {
  CustomerDashboardPage,
  CustomerLoyaltyPage,
  CustomerOrdersPage,
  CustomerProfilePage,
  CustomerSupportPage
} from './pages/customer/CustomerPortalPages';
import {
  BiAnalyticsDashboardPage,
  OwnerMobileControlPage
} from './pages/app/OwnerAndBiDashboardPages';
import {
  DeliveryDispatchPage,
  KdsBoardPage,
  OrdersHubPage
} from './pages/app/OrdersKdsDeliveryPages';
import {
  InventoryManagementPage,
  ProcurementSuppliersPage,
  RecipesAndMenuPage
} from './pages/app/RecipesInventoryProcurementPages';
import {
  FinanceAndGstPage,
  WorkforceAndShiftsPage
} from './pages/app/FinanceWorkforcePages';
import {
  AdminControlPage,
  AiAssistantPage,
  CrmAndMarketingPage
} from './pages/app/CrmMarketingAiAdminPages';

const ProtectedRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactElement;
}> = ({ allowedRoles, children }) => {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas p-8 flex items-center justify-center">
        <div className="max-w-md w-full space-y-3">
          <SkeletonBlock className="h-12" />
          <SkeletonBlock className="h-44" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DEFAULT_HOME[user.role] || '/'} replace />;
  }

  return children;
};

const NotFoundPage: React.FC = () => (
  <PublicLayout>
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <p className="text-sm font-extrabold text-brand-600 uppercase tracking-widest">404</p>
      <h1 className="font-display text-3xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="text-sm text-slate-600">
        The requested route does not exist in Cloud Kitchen 360°.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link to="/">
          <Button>Return Home</Button>
        </Link>
        <Link to="/menu">
          <Button variant="outline">Browse Menu</Button>
        </Link>
      </div>
    </div>
  </PublicLayout>
);

const AppRoutes: React.FC = () => {
  const { toasts, dismissToast } = useAuth();

  return (
    <>
      <Routes>
        {/* Public Storefront & Information */}
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/menu/:itemId" element={<MenuItemDetailPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/catering" element={<CateringPage />} />
        <Route path="/track" element={<TrackOrderPage />} />
        <Route path="/faq" element={<FaqAndContactPage mode="faq" />} />
        <Route path="/contact" element={<FaqAndContactPage mode="contact" />} />
        <Route path="/legal/terms" element={<LegalPage doc="terms" />} />
        <Route path="/legal/privacy" element={<LegalPage doc="privacy" />} />

        {/* Authentication */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<LoginPage adminMode />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Customer Portal */}
        <Route
          path="/account"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/orders"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/loyalty"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerLoyaltyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/profile"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/support"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <CustomerSupportPage />
            </ProtectedRoute>
          }
        />

        {/* Kitchen Operations, ERP & Owner Mobile Control Centre */}
        <Route
          path="/app/owner"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/owner']}>
              <OwnerMobileControlPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/dashboard"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/dashboard']}>
              <BiAnalyticsDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/orders"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/orders']}>
              <OrdersHubPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/kds"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/kds']}>
              <KdsBoardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/delivery"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/delivery']}>
              <DeliveryDispatchPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/recipes"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/recipes']}>
              <RecipesAndMenuPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/inventory"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/inventory']}>
              <InventoryManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/procurement"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/procurement']}>
              <ProcurementSuppliersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/finance"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/finance']}>
              <FinanceAndGstPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/workforce"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/workforce']}>
              <WorkforceAndShiftsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/crm"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/crm']}>
              <CrmAndMarketingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/ai-assistant"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/ai-assistant']}>
              <AiAssistantPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/admin"
          element={
            <ProtectedRoute allowedRoles={APP_ROUTE_ROLES['/app/admin']}>
              <AdminControlPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </HashRouter>
  );
}
