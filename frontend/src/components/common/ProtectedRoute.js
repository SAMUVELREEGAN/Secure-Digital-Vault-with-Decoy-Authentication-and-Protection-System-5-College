import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingScreen } from './UI';

export function UserProtectedRoute({ children }) {
  const { isUserAuthenticated, userLoading } = useAuth();
  const location = useLocation();

  // Only block when we have no session yet and are still checking
  if (userLoading && !isUserAuthenticated) {
    return <LoadingScreen message="Verifying session..." />;
  }

  if (!isUserAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export function AdminProtectedRoute({ children }) {
  const { isAdminAuthenticated, adminLoading } = useAuth();
  const location = useLocation();

  if (adminLoading && !isAdminAuthenticated) {
    return <LoadingScreen message="Verifying admin session..." />;
  }

  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export function GuestUserRoute({ children }) {
  const { isUserAuthenticated, userLoading } = useAuth();

  if (userLoading && !isUserAuthenticated) {
    return <LoadingScreen message="Loading..." />;
  }

  if (isUserAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function GuestAdminRoute({ children }) {
  const { isAdminAuthenticated, adminLoading } = useAuth();

  if (adminLoading && !isAdminAuthenticated) {
    return <LoadingScreen message="Loading..." />;
  }

  if (isAdminAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}
