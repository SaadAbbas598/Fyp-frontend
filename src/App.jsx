import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout, RequireRole, homeFor } from './components/Layout';
import Login from './pages/Login';
import Analyze from './pages/Analyze';
import Dashboard from './pages/Dashboard';
import Predictions from './pages/Predictions';
import PredictionDetail from './pages/PredictionDetail';
import ReviewQueue from './pages/ReviewQueue';
import Evaluation from './pages/Evaluation';
import AdminUsers from './pages/AdminUsers';
import Help from './pages/Help';

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

const guard = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/dashboard" element={guard(['reviewer', 'researcher', 'admin'], <Dashboard />)} />
            <Route path="/review" element={guard(['reviewer', 'admin'], <ReviewQueue />)} />
            <Route path="/predictions" element={guard(['reviewer', 'admin'], <Predictions />)} />
            <Route path="/predictions/:id" element={guard(['reviewer', 'admin'], <PredictionDetail />)} />
            <Route path="/evaluation" element={guard(['researcher', 'reviewer', 'admin'], <Evaluation />)} />
            <Route path="/admin/users" element={guard(['admin'], <AdminUsers />)} />
            <Route path="/help" element={<Help />} />
            <Route path="*" element={<div className="page"><div className="card empty-state"><strong>Page not found</strong></div></div>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
