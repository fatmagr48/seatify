import { useCallback, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import SiteHeader from './components/SiteHeader';
import IntroLoader from './components/IntroLoader';
import { shouldShowIntro } from './components/introState';
import Landing from './pages/Landing';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import Register from './pages/Register';
import Trips from './pages/Trips';
import SeatSelection from './pages/SeatSelection';
import AdminDashboard from './pages/AdminDashboard';
import PaymentPage from './pages/PaymentPage';

function PrivateRoute({ children, reqAdmin = false }) {
  const token = localStorage.getItem('token');
  const isAdmin = localStorage.getItem('is_admin') === 'true';
  
  if (!token) {
    return <Navigate to="/login" replace={false} />;
  }
  
  if (reqAdmin && !isAdmin) {
    return <Navigate to="/trips" replace={false} />;
  }
  
  return children;
}

// Yeni tasarıma geçmiş sayfalar tam genişlik kullanır; diğerleri eski kapsayıcıda kalır
const REDESIGNED_PATHS = ['/login'];

function Layout({ children, inert }) {
  const { pathname } = useLocation();
  const shellClass = REDESIGNED_PATHS.includes(pathname) ? 'sf-shell' : 'app-container';
  return (
    <div inert={inert} style={{ display: 'contents' }}>
      <SiteHeader />
      <main id="sf-main" className={shellClass} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

function App() {
  const [showIntro, setShowIntro] = useState(shouldShowIntro);
  const handleIntroDone = useCallback(() => setShowIntro(false), []);

  return (
    <ToastProvider>
      {showIntro && <IntroLoader onDone={handleIntroDone} />}
      <BrowserRouter>
        <Layout inert={showIntro}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/trips" element={<PrivateRoute><Trips /></PrivateRoute>} />
            <Route path="/trips/:tripId" element={<PrivateRoute><SeatSelection /></PrivateRoute>} />
            <Route path="/payment" element={<PrivateRoute><PaymentPage /></PrivateRoute>} />
            
            <Route path="/admin" element={<PrivateRoute reqAdmin={true}><AdminDashboard /></PrivateRoute>} />
            
            <Route path="*" element={<Navigate to="/" replace={false} />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
