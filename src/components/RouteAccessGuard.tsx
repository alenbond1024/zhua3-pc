import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { message } from 'antd';
import { canAccessPath, getFirstAccessiblePath, subscribeAdminAuth } from '../stores/adminAuth';

const NO_ACCESS_TOAST = '无权访问该路由，已为您跳转至可访问页面';

/**
 * 已登录前提下：当前 URL 不在该管理员 routes（或角色兜底）内时，toast 并 replace 到首个可访问路由
 */
export default function RouteAccessGuard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [authRev, setAuthRev] = useState(0);
  const lastToastPathRef = useRef<string | null>(null);

  useEffect(() => {
    return subscribeAdminAuth(() => setAuthRev((n) => n + 1));
  }, []);

  useEffect(() => {
    if (pathname === '/' || pathname === '') {
      return;
    }
    if (canAccessPath(pathname)) {
      lastToastPathRef.current = null;
      return;
    }
    const target = getFirstAccessiblePath();
    if (pathname === target) {
      return;
    }
    if (lastToastPathRef.current !== pathname) {
      message.warning(NO_ACCESS_TOAST);
      lastToastPathRef.current = pathname;
    }
    navigate(target, { replace: true });
  }, [pathname, navigate, authRev]);

  return <Outlet />;
}
