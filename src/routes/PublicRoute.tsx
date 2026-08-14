import { Navigate } from "react-router-dom";
import { ReactNode } from "react";
import { getDefaultAuthenticatedPath, isAuthenticated } from "@/utils/auth";

interface PublicRouteProps {
  children: ReactNode;
}

const PublicRoute = ({ children }: PublicRouteProps) => {
  if (isAuthenticated()) {
    return <Navigate to={getDefaultAuthenticatedPath()} replace />;
  }

  return <>{children}</>;
};

export default PublicRoute;
