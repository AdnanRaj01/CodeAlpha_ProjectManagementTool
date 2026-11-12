import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';
import SocketManager from './components/SocketManager.jsx';
import { FullPageSpinner } from './components/Spinner.jsx';
import useAuth from './hooks/useAuth.js';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

// Code splitting: these pages (and the drag & drop library) load only when needed
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ProjectBoard = lazy(() => import('./pages/ProjectBoard.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// "/" shows the public landing page. It renders immediately (no spinner) and logged-in users are redirected.
function Home() {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : <Landing />;
}

export default function App() {
  return (
    <>
      <SocketManager />
      <Suspense fallback={<FullPageSpinner />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects/:id" element={<ProjectBoard />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}