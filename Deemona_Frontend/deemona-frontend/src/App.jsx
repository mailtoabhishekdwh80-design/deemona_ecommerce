import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import Navbar    from './components/Navbar.jsx';
import Footer    from './components/Footer.jsx';
import Spinner   from './components/Spinner.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import ActivityTracker from './components/ActivityTracker.jsx';
import ProductRecos from './components/ProductRecos.jsx';
import { CompareProvider, CompareBar } from './context/CompareContext.jsx';
import { useAuth } from './context/AuthContext.jsx';

// Lazy-load pages for code splitting
const Home        = lazy(() => import('./pages/Home.jsx'));
const Shop        = lazy(() => import('./pages/Shop.jsx'));
const Product     = lazy(() => import('./pages/Product.jsx'));
const Cart        = lazy(() => import('./pages/Cart.jsx'));
const Checkout    = lazy(() => import('./pages/Checkout.jsx'));
const Auth        = lazy(() => import('./pages/Auth.jsx'));
const Profile     = lazy(() => import('./pages/Profile.jsx'));
const Orders      = lazy(() => import('./pages/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'));
const Wishlist    = lazy(() => import('./pages/Wishlist.jsx'));
const NotFound    = lazy(() => import('./pages/NotFound.jsx'));
const Compare     = lazy(() => import('./pages/Compare.jsx'));
const VerticalStore = lazy(() => import('./pages/VerticalStore.jsx'));
const Terms       = lazy(() => import('./pages/legal/Terms.jsx'));
const Privacy     = lazy(() => import('./pages/legal/Privacy.jsx'));
const AUP         = lazy(() => import('./pages/legal/AUP.jsx'));

// Admin pages
const AdminLayout    = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const AdminProducts  = lazy(() => import('./pages/admin/Products.jsx'));
const AdminOrders    = lazy(() => import('./pages/admin/Orders.jsx'));
const AdminCustomers = lazy(() => import('./pages/admin/Customers.jsx'));
const AdminInventory = lazy(() => import('./pages/admin/Inventory.jsx'));
const AdminSellers   = lazy(() => import('./pages/admin/Sellers.jsx'));
const AdminReports   = lazy(() => import('./pages/admin/Reports.jsx'));
const AdminReturns   = lazy(() => import('./pages/admin/Returns.jsx'));
const AdminSpecs     = lazy(() => import('./pages/admin/Specs.jsx'));
const AdminCod       = lazy(() => import('./pages/admin/Cod.jsx'));
const AdminFraud     = lazy(() => import('./pages/admin/Fraud.jsx'));
const AdminReconcile = lazy(() => import('./pages/admin/Reconciliation.jsx'));
const AdminToday = lazy(() => import('./pages/admin/Today.jsx'));
const AdminSupport = lazy(() => import('./pages/admin/Support.jsx'));
const AdminMonitor = lazy(() => import('./pages/admin/Monitoring.jsx'));
const AdminAuditLog  = lazy(() => import('./pages/admin/AuditLog.jsx'));
const AdminSecurity  = lazy(() => import('./pages/admin/Security.jsx'));
const Help = lazy(() => import('./pages/Help.jsx'));
const SellerPortal   = lazy(() => import('./pages/seller/SellerPortal.jsx'));

function RequireAuth({ children }) {
  const { isAuthed, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner full />;
  if (!isAuthed) return <Navigate to="/auth" state={{ from: location }} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { isAuthed, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner full />;
  if (!isAuthed) return <Navigate to="/auth" state={{ from: location }} replace />;
  if (!isAdmin)  return <Navigate to="/" replace />;
  return children;
}

function RedirectIfAuthed({ children }) {
  const { isAuthed, user } = useAuth();
  if (user?.setupOnly) return <Navigate to="/admin/security" replace />;
  return isAuthed ? <Navigate to="/" replace /> : children;
}

// No footer on admin pages
const NO_FOOTER = ['/admin'];

// Old link format /products/:id → the product page
const ToProduct = () => { const { id } = useParams(); return <Navigate to={`/product/${id}`} replace />; };

export default function App() {
  const { pathname } = useLocation();
  const hideFooter = NO_FOOTER.some(p => pathname.startsWith(p));

  return (
    <CompareProvider>
    <div className="app">
      <ActivityTracker />
      <Navbar />
      <main>
        <Suspense fallback={<Spinner full />}>
          <Routes>
            {/* Public */}
            <Route path="/"             element={<Home />} />
            <Route path="/shop"         element={<Shop />} />
            <Route path="/shop/:category" element={<Shop />} />
            <Route path="/product/:id"  element={<Product />} />
            <Route path="/products/:id"  element={<ToProduct />} />
            <Route path="/search"       element={<Shop />} />
            <Route path="/compare"      element={<Compare />} />

            {/* Phase 4: branded vertical landing pages */}
            <Route path="/lab-kits"     element={<VerticalStore slug="lab-kits" />} />
            <Route path="/pawbook"      element={<VerticalStore slug="pawbook" />} />
            <Route path="/rasoi"        element={<VerticalStore slug="rasoi" />} />

            {/* Auth */}
            <Route path="/auth"         element={<RedirectIfAuthed><Auth /></RedirectIfAuthed>} />
            <Route path="/auth/reset-password/:token" element={<Auth mode="reset" />} />

            {/* Protected customer routes */}
            <Route path="/cart"         element={<RequireAuth><Cart /></RequireAuth>} />
            <Route path="/checkout"     element={<RequireAuth><Checkout /></RequireAuth>} />
            <Route path="/orders"       element={<RequireAuth><Orders /></RequireAuth>} />
            <Route path="/orders/:id"   element={<RequireAuth><OrderDetail /></RequireAuth>} />
            <Route path="/wishlist"     element={<RequireAuth><Wishlist /></RequireAuth>} />
            <Route path="/profile"      element={<RequireAuth><Profile /></RequireAuth>} />

            {/* Seller portal (own login; API is feature-flagged server-side) */}
            <Route path="/seller/*" element={<SellerPortal />} />

            {/* Admin */}
            <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
              <Route index         element={<AdminDashboard />} />
              <Route path="products"  element={<AdminProducts />} />
              <Route path="orders"    element={<AdminOrders />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="inventory" element={<AdminInventory />} />
              <Route path="sellers"   element={<AdminSellers />} />
              <Route path="reports"   element={<AdminReports />} />
              <Route path="returns"   element={<AdminReturns />} />
              <Route path="specs"     element={<AdminSpecs />} />
              <Route path="cod"       element={<AdminCod />} />
              <Route path="fraud"     element={<AdminFraud />} />
              <Route path="reconciliation" element={<AdminReconcile />} />
              <Route path="today" element={<AdminToday />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="monitoring" element={<AdminMonitor />} />
              <Route path="audit-log" element={<AdminAuditLog />} />
              <Route path="security"  element={<AdminSecurity />} />
            </Route>

            <Route path="/help" element={<Help />} />
            <Route path="/legal/terms"   element={<Terms />} />
            <Route path="/legal/privacy" element={<Privacy />} />
            <Route path="/legal/aup"     element={<AUP />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <ProductRecos />
      </main>
      {!hideFooter && <Footer />}
      <ChatWidget />
      <CompareBar />
    </div>
    </CompareProvider>
  );
}
