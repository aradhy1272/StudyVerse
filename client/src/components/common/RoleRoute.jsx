import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const RoleRoute = ({ roles }) => {
  const { user } = useAuth();

  if (!roles.includes(user?.role)) {
    return <Navigate to={user?.role === 'teacher' ? '/teacher' : '/dashboard'} replace />;
  }

  return <Outlet />;
};

export default RoleRoute;
