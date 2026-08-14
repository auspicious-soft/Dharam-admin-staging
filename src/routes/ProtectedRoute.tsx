import { Navigate, useLocation } from "react-router-dom";
import { ReactNode } from "react";
import {
  getAccessKeyForPath,
  getDefaultAuthenticatedPath,
  hasAccess,
  isAuthenticated,
} from "@/utils/auth";

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  const accessKey = getAccessKeyForPath(location.pathname);
  if (accessKey && !hasAccess(accessKey)) {
    const defaultPath = getDefaultAuthenticatedPath();
    if (defaultPath !== location.pathname) {
      return <Navigate to={defaultPath} replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
