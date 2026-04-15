import { createHashRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from '../components/Layout';
import AuthGuard from '../components/AuthGuard';
import { getDefaultNavigatePath } from '../stores/adminAuth';
import { Spin } from 'antd';

function DefaultHomeRedirect() {
  return <Navigate to={getDefaultNavigatePath()} replace />;
}

const lazyLoad = (fn: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazy(fn);
  return (
    <Suspense fallback={<Spin size="large" style={{ padding: 48 }} />}>
      <C />
    </Suspense>
  );
};

export const router = createHashRouter([
  { path: '/login', element: lazyLoad(() => import('../pages/login/Login')) },
  {
    path: '/',
    element: (
      <AuthGuard>
        <Layout />
      </AuthGuard>
    ),
    children: [
      { index: true, element: <DefaultHomeRedirect /> },
      {
        path: 'no-permission',
        element: lazyLoad(() => import('../pages/no-permission/NoPermission')),
      },
      {
        path: 'daycare-order',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/daycare-order/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/daycare-order/Detail')) },
        ],
      },
      {
        path: 'training-order',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/training-order/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/training-order/Detail')) },
        ],
      },
      {
        path: 'membership-order',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/membership-order/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/membership-order/Detail')) },
        ],
      },
      {
        path: 'dogs',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/dogs/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/dogs/Detail')) },
        ],
      },
      {
        path: 'pickup-calendar',
        element: lazyLoad(() => import('../pages/pickup-calendar/List')),
      },
      {
        path: 'sku',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/sku/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/sku/Detail')) },
        ],
      },
      {
        path: 'spu',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/spu/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/spu/Detail')) },
        ],
      },
      {
        path: 'campus',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/campus/List')) },
          { path: 'calendar', element: lazyLoad(() => import('../pages/campus/Calendar')) },
          { path: ':id', element: lazyLoad(() => import('../pages/campus/Detail')) },
        ],
      },
      {
        path: 'coupon',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/coupon/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/coupon/Detail')) },
        ],
      },
      {
        path: 'good-vote',
        element: lazyLoad(() => import('../pages/good-vote/List')),
      },
      {
        path: 'campus-life',
        element: lazyLoad(() => import('../pages/campus-life/List')),
      },
      {
        path: 'dog-daily-record',
        element: lazyLoad(() => import('../pages/dog-daily-record/List')),
      },
      {
        path: 'admins',
        element: lazyLoad(() => import('../pages/admins/List')),
      },
      {
        path: 'users',
        children: [
          { index: true, element: lazyLoad(() => import('../pages/users/List')) },
          { path: ':id', element: lazyLoad(() => import('../pages/users/Detail')) },
        ],
      },
    ],
  },
]);
