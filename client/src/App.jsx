import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar       from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute   from './components/AdminRoute';
import Login        from './pages/Login';
import Register     from './pages/Register';
import Dashboard    from './pages/Dashboard';
import Tasks        from './pages/Tasks';
import Projects     from './pages/Projects';
import Users        from './pages/Users';

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public */}
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected */}
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/tasks"     element={<PrivateRoute><Tasks /></PrivateRoute>} />
          <Route path="/projects"  element={<PrivateRoute><Projects /></PrivateRoute>} />

          {/* Admin only */}
          <Route path="/users" element={<AdminRoute><Users /></AdminRoute>} />

          {/* Default */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
