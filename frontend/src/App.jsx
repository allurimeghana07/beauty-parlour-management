import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SalonProvider } from './context/SalonContext';
import PublicLayout from './layouts/PublicLayout';
import { ProtectedRoute } from './components/UI';

// Public Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailsPage from './pages/ServiceDetailsPage';
import BeauticiansPage from './pages/BeauticiansPage';
import OffersPage from './pages/OffersPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BookingPage from './pages/BookingPage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';

// Customer Pages
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import CustomerAppointmentsPage from './pages/CustomerAppointmentsPage';
import CustomerProfilePage from './pages/CustomerProfilePage';

// Beautician Pages
import BeauticianDashboardPage from './pages/BeauticianDashboardPage';
import BeauticianAvailabilityPage from './pages/BeauticianAvailabilityPage';

// Admin Pages
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminServicesPage from './pages/AdminServicesPage';
import AdminAppointmentsPage from './pages/AdminAppointmentsPage';
import AdminReportsPage from './pages/AdminReportsPage';
import {
  AdminCustomersPage,
  AdminBeauticiansPage,
  AdminSchedulesPage,
  AdminOffersPage,
  AdminReviewsPage,
  AdminSettingsPage,
} from './pages/AdminManagePages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SalonProvider>
            <ScrollToTop />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
              <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
              <Route path="/services" element={<PublicLayout><ServicesPage /></PublicLayout>} />
              <Route path="/services/:id" element={<PublicLayout><ServiceDetailsPage /></PublicLayout>} />
              <Route path="/beauticians" element={<PublicLayout><BeauticiansPage /></PublicLayout>} />
              <Route path="/offers" element={<PublicLayout><OffersPage /></PublicLayout>} />
              <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
              <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
              <Route path="/register" element={<PublicLayout><RegisterPage /></PublicLayout>} />
              <Route path="/book" element={<PublicLayout><BookingPage /></PublicLayout>} />
              <Route
                path="/booking-confirmation/:bookingId"
                element={
                  <ProtectedRoute>
                    <PublicLayout><BookingConfirmationPage /></PublicLayout>
                  </ProtectedRoute>
                }
              />

              {/* Customer Portal */}
              <Route
                path="/customer/dashboard"
                element={
                  <ProtectedRoute roles={['customer']}>
                    <CustomerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/appointments"
                element={
                  <ProtectedRoute roles={['customer']}>
                    <CustomerAppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/profile"
                element={
                  <ProtectedRoute roles={['customer']}>
                    <CustomerProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Beautician Portal */}
              <Route
                path="/beautician/dashboard"
                element={
                  <ProtectedRoute roles={['beautician']}>
                    <BeauticianDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/beautician/availability"
                element={
                  <ProtectedRoute roles={['beautician']}>
                    <BeauticianAvailabilityPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Portal */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/services"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminServicesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/appointments"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminAppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminCustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/beauticians"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminBeauticiansPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/schedules"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminSchedulesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/offers"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminOffersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reviews"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminReviewsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminSettingsPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SalonProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
