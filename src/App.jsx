import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { PreferencesProvider } from '@/lib/preferences';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import Home from '@/pages/Home';
import MerchantDashboard from '@/pages/MerchantDashboard';
import NewDelivery from '@/pages/NewDelivery';
import MerchantDelivery from '@/pages/MerchantDelivery';
import CourierHome from '@/pages/CourierHome';
import CourierMission from '@/pages/CourierMission';
import CourierJobs from '@/pages/CourierJobs';
import TrackingLookup from '@/pages/TrackingLookup';
import ClientTracking from '@/pages/ClientTracking';
import AdminDashboard from '@/pages/AdminDashboard';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Espace from '@/pages/Espace';
import Shop from '@/pages/Shop';
import WorkHistory from '@/pages/WorkHistory';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/commercant" element={<MerchantDashboard />} />
      <Route path="/commercant/nouvelle" element={<NewDelivery />} />
      <Route path="/commercant/course/:id" element={<MerchantDelivery />} />
      <Route path="/livreur" element={<CourierHome />} />
      <Route path="/livreur/courses" element={<CourierJobs />} />
      <Route path="/livreur/course/:id" element={<CourierMission />} />
      <Route path="/suivi" element={<TrackingLookup />} />
      <Route path="/suivi/:token" element={<ClientTracking />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/boutique/:merchantId" element={<Shop />} />
      <Route path="/espace" element={<Espace />} />
      <Route path="/historique" element={<WorkHistory />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <PreferencesProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </PreferencesProvider>
  )
}

export default App