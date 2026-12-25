import { lazy, Suspense, useCallback, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import SiteHeader from './components/SiteHeader';
import IntroLoader from './components/IntroLoader';
import { shouldShowIntro } from './components/introState';
// Tanıtım sayfası (GSAP dahil) ayrı bir parça olarak yalnızca "/" açılınca yüklenir
const Landing = lazy(() => import('./pages/Landing'));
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

// "/": giriş yapmış kullanıcı doğrudan sefer aramaya gider, diğerleri tanıtımı görür
function HomeRoute() {
  if (localStorage.getItem('token')) {
    return <Navigate to="/trips" replace />;
  }
  return (
    <Suspense fallback={null}>
      <Landing />
    </Suspense>
  );
}

// introPhase: 'active' (yükleme ekranı sayıyor) -> 'leaving' (yukarı kayıyor) -> 'done'
// Sayfa animasyonları 'leaving' anında başlar; böylece yükleme ekranından kesintisiz geçilir.
function Layout({ children, introPhase }) {
  return (
    <div
      className="sf-app"
      data-intro={introPhase === 'active' ? 'active' : undefined}
      inert={introPhase !== 'done'}
      style={{ display: 'contents' }}
    >
      <SiteHeader />
      <main id="sf-main" className="sf-shell" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

function App() {
  const [introPhase, setIntroPhase] = useState(() => (shouldShowIntro() ? 'active' : 'done'));
  const handleIntroLeave = useCallback(() => setIntroPhase('leaving'), []);
  const handleIntroDone = useCallback(() => setIntroPhase('done'), []);

  return (
    <ToastProvider>
      {introPhase !== 'done' && <IntroLoader onLeave={handleIntroLeave} onDone={handleIntroDone} />}
      <BrowserRouter>
        <Layout introPhase={introPhase}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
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
