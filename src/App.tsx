import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { DbProvider } from './store/dbStore';
import { ToastContainer } from './components/Toast';
import { RoleGuard } from './components/RoleGuard';
import { PageSkeleton } from './components/PageSkeleton';

// Lazy-loaded pages per role for optimal code splitting
const HomePage = lazy(() =>
  import('./pages/customer/HomePage').then((m) => ({ default: m.HomePage }))
);
const CategoryCatalogPage = lazy(() =>
  import('./pages/customer/CategoryCatalogPage').then((m) => ({
    default: m.CategoryCatalogPage,
  }))
);
const TopUpPage = lazy(() =>
  import('./pages/customer/TopUpPage').then((m) => ({ default: m.TopUpPage }))
);
const PromosPage = lazy(() =>
  import('./pages/customer/PromosPage').then((m) => ({ default: m.PromosPage }))
);
const MyOrdersPage = lazy(() =>
  import('./pages/customer/MyOrdersPage').then((m) => ({ default: m.MyOrdersPage }))
);
const SupportPage = lazy(() =>
  import('./pages/customer/SupportPage').then((m) => ({ default: m.SupportPage }))
);

const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const AdminOrders = lazy(() =>
  import('./pages/admin/AdminOrders').then((m) => ({ default: m.AdminOrders }))
);
const AdminCatalog = lazy(() =>
  import('./pages/admin/AdminCatalog').then((m) => ({ default: m.AdminCatalog }))
);
const AdminPromos = lazy(() =>
  import('./pages/admin/AdminPromos').then((m) => ({ default: m.AdminPromos }))
);
const AdminUsers = lazy(() =>
  import('./pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsers }))
);
const AdminSupport = lazy(() =>
  import('./pages/admin/AdminSupport').then((m) => ({ default: m.AdminSupport }))
);
const AdminSystem = lazy(() =>
  import('./pages/admin/AdminSystem').then((m) => ({ default: m.AdminSystem }))
);

const FinanceDashboard = lazy(() =>
  import('./pages/finance/FinanceDashboard').then((m) => ({ default: m.FinanceDashboard }))
);
const FinancePayments = lazy(() =>
  import('./pages/finance/FinancePayments').then((m) => ({ default: m.FinancePayments }))
);
const FinanceRefunds = lazy(() =>
  import('./pages/finance/FinanceRefunds').then((m) => ({ default: m.FinanceRefunds }))
);
const FinanceReports = lazy(() =>
  import('./pages/finance/FinanceReports').then((m) => ({ default: m.FinanceReports }))
);

const ManagementDashboard = lazy(() =>
  import('./pages/management/ManagementDashboard').then((m) => ({
    default: m.ManagementDashboard,
  }))
);
const ManagementAnalytics = lazy(() =>
  import('./pages/management/ManagementAnalytics').then((m) => ({
    default: m.ManagementAnalytics,
  }))
);
const ManagementReports = lazy(() =>
  import('./pages/management/ManagementReports').then((m) => ({
    default: m.ManagementReports,
  }))
);
const ManagementIntegrity = lazy(() =>
  import('./pages/management/ManagementIntegrity').then((m) => ({
    default: m.ManagementIntegrity,
  }))
);
const ManagementUsers = lazy(() =>
  import('./pages/management/ManagementUsers').then((m) => ({
    default: m.ManagementUsers,
  }))
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <DbProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            {/* Customer Storefront */}
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<Navigate to="/catalog/all" replace />} />
            <Route path="/catalog/:group" element={<CategoryCatalogPage />} />
            <Route path="/topup/:gameId" element={<TopUpPage />} />
            <Route path="/promos" element={<PromosPage />} />
            <Route
              path="/orders"
              element={
                <RoleGuard allowed={['customer', 'management']}>
                  <MyOrdersPage />
                </RoleGuard>
              }
            />
            <Route
              path="/support"
              element={
                <RoleGuard allowed={['customer', 'management']}>
                  <SupportPage />
                </RoleGuard>
              }
            />

            {/* Universal Profile */}
            <Route path="/profile" element={<ProfilePage />} />

            {/* Admin Operator (Minimalist CRUD - No Dashboard) */}
            <Route
              path="/admin"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <Navigate to="/admin/orders" replace />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminOrders />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/catalog"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminCatalog />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/promos"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminPromos />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminUsers />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/support"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminSupport />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/system"
              element={
                <RoleGuard allowed={['admin', 'management']}>
                  <AdminSystem />
                </RoleGuard>
              }
            />

            {/* Finance */}
            <Route
              path="/finance"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <FinanceDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/finance/payments"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <FinancePayments />
                </RoleGuard>
              }
            />
            <Route
              path="/finance/refunds"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <FinanceRefunds />
                </RoleGuard>
              }
            />
            <Route
              path="/finance/reports"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <FinanceReports />
                </RoleGuard>
              }
            />

            {/* Management & Finance Shared Executive/SQL Routes + Exclusive Account/Role Route */}
            <Route
              path="/management"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <ManagementDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/management/analytics"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <ManagementAnalytics />
                </RoleGuard>
              }
            />
            <Route
              path="/management/reports"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <ManagementReports />
                </RoleGuard>
              }
            />
            <Route
              path="/management/integrity"
              element={
                <RoleGuard allowed={['finance', 'management']}>
                  <ManagementIntegrity />
                </RoleGuard>
              }
            />
            <Route
              path="/management/users"
              element={
                <RoleGuard allowed={['management']}>
                  <ManagementUsers />
                </RoleGuard>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </DbProvider>
  );
};

export default App;
