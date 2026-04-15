import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAdminAuthState, subscribeAdminAuth } from '../stores/adminAuth';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(getAdminAuthState);
  const location = useLocation();

  useEffect(() => {
    setState(getAdminAuthState());
    const unsub = subscribeAdminAuth(() => setState(getAdminAuthState()));
    return unsub;
  }, []);

  if (!state.isLoggedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
