import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import {
  UserProtectedRoute,
  AdminProtectedRoute,
  GuestUserRoute,
  GuestAdminRoute,
} from './components/common/ProtectedRoute';

import Landing from './pages/Landing';
import UserLogin from './pages/user/Login';
import Register from './pages/user/Register';
import Recovery from './pages/user/Recovery';
import UserDashboard from './pages/user/Dashboard';
import Vault from './pages/user/Vault';
import Profile from './pages/user/Profile';

import AdminLogin from './pages/admin/Login';
import AdminDashboard from './pages/admin/Dashboard';
import Users from './pages/admin/Users';
import UserDetail from './pages/admin/UserDetail';
import Activities from './pages/admin/Activities';
import VaultRecords from './pages/admin/VaultRecords';
import Reports from './pages/admin/Reports';
import Admins from './pages/admin/Admins';

import './styles/app.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />

          <Route
            path="/login"
            element={
              <GuestUserRoute>
                <UserLogin />
              </GuestUserRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestUserRoute>
                <Register />
              </GuestUserRoute>
            }
          />
          <Route path="/recovery" element={<Recovery />} />

          <Route
            path="/dashboard"
            element={
              <UserProtectedRoute>
                <UserDashboard />
              </UserProtectedRoute>
            }
          />
          <Route
            path="/vault"
            element={
              <UserProtectedRoute>
                <Vault />
              </UserProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <UserProtectedRoute>
                <Profile />
              </UserProtectedRoute>
            }
          />

          <Route
            path="/admin/login"
            element={
              <GuestAdminRoute>
                <AdminLogin />
              </GuestAdminRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminProtectedRoute>
                <Users />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/users/:id"
            element={
              <AdminProtectedRoute>
                <UserDetail />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/activities"
            element={
              <AdminProtectedRoute>
                <Activities />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/vaults"
            element={
              <AdminProtectedRoute>
                <VaultRecords />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <AdminProtectedRoute>
                <Reports />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/admins"
            element={
              <AdminProtectedRoute>
                <Admins />
              </AdminProtectedRoute>
            }
          />

          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
