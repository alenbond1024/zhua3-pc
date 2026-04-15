import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, Drawer, Dropdown, Layout as AntLayout, Menu } from 'antd';
import { DownOutlined, LogoutOutlined, MenuOutlined } from '@ant-design/icons';
import logoImg from '../assets/main.jpg';
import { adminAuthStore, getCampusScopeIds, subscribeAdminAuth } from '../stores/adminAuth';
import { useEffect, useMemo } from 'react';
import type { AdminRouteItem } from '../types/admin';
import RouteAccessGuard from './RouteAccessGuard';
import { useIsMobile } from '../hooks/useIsMobile';
import { useCampusOptions } from '../hooks/useCampusOptions';

const { Header, Sider, Content } = AntLayout;

function menuFromRoutes(routes: AdminRouteItem[]): { key: string; path: string; label: string }[] {
  return routes.map((r) => ({
    key: r.path,
    path: r.path,
    label: r.title,
  }));
}

/** 当前 path 对应菜单选中项（优先最长前缀，如 /campus/calendar） */
function selectedMenuKey(pathname: string, items: { path: string }[]): string {
  const sorted = [...items].sort((a, b) => b.path.length - a.path.length);
  const hit = sorted.find((i) => pathname === i.path || pathname.startsWith(i.path + '/'));
  return hit?.path ?? '';
}

export default function Layout() {
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const [routes, setRoutes] = useState<AdminRouteItem[]>(adminAuthStore.routes);
  const [adminName, setAdminName] = useState(adminAuthStore.adminInfo?.name ?? '');
  const [campusScopeIds, setCampusScopeIds] = useState<string[]>(getCampusScopeIds());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { options: campusOptions } = useCampusOptions();

  const menuItems = useMemo(() => menuFromRoutes(routes), [routes]);
  const selected = selectedMenuKey(pathname, menuItems);

  useEffect(() => {
    setRoutes(adminAuthStore.routes);
    setAdminName(adminAuthStore.adminInfo?.name ?? '');
    const unsub = subscribeAdminAuth(() => {
      setRoutes(adminAuthStore.routes);
      setAdminName(adminAuthStore.adminInfo?.name ?? '');
      setCampusScopeIds(getCampusScopeIds());
    });
    return unsub;
  }, []);

  const campusScopeText = useMemo(() => {
    if (campusScopeIds.length === 0) return '所有门店';
    const map = new Map(campusOptions.map((x) => [x.value, x.label]));
    const names = campusScopeIds.map((id) => map.get(id)).filter((x): x is string => !!x);
    return names.length > 0 ? names.join('/') : campusScopeIds.join('/');
  }, [campusScopeIds, campusOptions]);
  const campusScopeNames = useMemo(() => {
    if (campusScopeIds.length === 0) return [];
    const map = new Map(campusOptions.map((x) => [x.value, x.label]));
    return campusScopeIds.map((id) => map.get(id) || id);
  }, [campusScopeIds, campusOptions]);

  const handleLogout = () => {
    adminAuthStore.logout();
  };

  const menuNode = (
    <Menu
      selectedKeys={selected ? [selected] : []}
      mode="inline"
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        borderInlineEnd: 'none',
        boxSizing: 'border-box',
      }}
      onClick={() => isMobile && setMobileNavOpen(false)}
      items={
        menuItems.length > 0
          ? menuItems.map((item) => ({
              key: item.key,
              label: <Link to={item.path}>{item.label}</Link>,
            }))
          : []
      }
    />
  );

  if (isMobile) {
    return (
      <AntLayout style={{ minHeight: '100vh', background: '#fff5f5' }}>
        {/* 移动端顶栏 */}
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            height: 56,
            lineHeight: '56px',
            borderBottom: '1px solid #f0f0f0',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <Button
              type="text"
              icon={<MenuOutlined style={{ fontSize: 18 }} />}
              onClick={() => setMobileNavOpen(true)}
              style={{ padding: '0 4px' }}
            />
            <img src={logoImg} alt="" style={{ height: 32, width: 32, objectFit: 'contain', borderRadius: 6 }} />
            <span style={{ fontWeight: 600, fontSize: 16, whiteSpace: 'nowrap' }}>后台管理</span>
            <span
              style={{
                fontSize: 12,
                color: 'rgba(0,0,0,0.55)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 160,
              }}
            >
              {campusScopeText}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 13, color: 'rgba(0,0,0,0.55)', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {adminName}
            </span>
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} size="small" />
          </div>
        </Header>

        {/* 移动端导航 Drawer */}
        <Drawer
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={logoImg} alt="" style={{ height: 32, width: 32, objectFit: 'contain', borderRadius: 6 }} />
              <span style={{ fontWeight: 600, fontSize: 16 }}>后台管理</span>
            </div>
          }
          placement="left"
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          width={240}
          styles={{ body: { padding: 0 } }}
        >
          {menuNode}
        </Drawer>

        <Content style={{ margin: 0, background: '#fff', padding: 12, minHeight: 'calc(100vh - 56px)' }}>
          <RouteAccessGuard />
        </Content>
      </AntLayout>
    );
  }

  return (
    <AntLayout style={{ minHeight: '100vh', background: '#fff5f5' }}>
      <Sider theme="light" width={220} style={{ background: '#fff', overflow: 'hidden' }}>
        {/* 单列 border-box：右边框算在列宽内，横线与竖线在右上角对齐 */}
        <div
          style={{
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            height: '100vh',
            width: '100%',
            maxWidth: '100%',
            borderRight: '1px solid #f0f0f0',
            background: '#fff',
          }}
        >
          <Header
            style={{
              flexShrink: 0,
              lineHeight: '64px',
              fontSize: 18,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '0 26px',
              margin: 0,
              background: '#fff',
              color: 'rgba(0, 0, 0, 0.88)',
              boxSizing: 'border-box',
            }}
          >
            <img src={logoImg} alt="" style={{ height: 40, width: 40, objectFit: 'contain', borderRadius: 8 }} />
            <span style={{ whiteSpace: 'nowrap' }}>后台管理</span>
          </Header>
          <div
            style={{
              flexShrink: 0,
              height: 1,
              width: '100%',
              boxSizing: 'border-box',
              background: '#f0f0f0',
            }}
            aria-hidden
          />
          {menuNode}
        </div>
      </Sider>
      <AntLayout>
        <Header
          style={{
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          {campusScopeIds.length === 0 ? (
            <span
              style={{
                color: 'rgba(0,0,0,0.65)',
                maxWidth: '60%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {campusScopeText}
            </span>
          ) : (
            <Dropdown
              menu={{
                items: campusScopeNames.map((name, idx) => ({
                  key: String(idx),
                  label: name,
                })),
              }}
              trigger={['click']}
            >
              <Button type="text" style={{ color: 'rgba(0,0,0,0.65)', maxWidth: '60%' }}>
                可见门店（{campusScopeNames.length}） <DownOutlined />
              </Button>
            </Dropdown>
          )}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: 16, color: 'rgba(0,0,0,0.65)' }}>{adminName}</span>
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout}>
              退出
            </Button>
          </div>
        </Header>
        <Content style={{ margin: 24, background: '#fff', padding: 24, minHeight: 280 }}>
          <RouteAccessGuard />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
