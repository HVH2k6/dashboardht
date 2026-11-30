import React, { useEffect, useState } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, Badge, Spin, Tooltip } from 'antd';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  DashboardOutlined, LogoutOutlined, UserOutlined, MenuFoldOutlined,
  MenuUnfoldOutlined, GlobalOutlined, AppstoreOutlined, FolderOpenOutlined,
  EnvironmentOutlined, ShopOutlined, ShoppingOutlined, MessageOutlined,
  GiftOutlined, HeartOutlined, FileTextOutlined, CalendarOutlined,
  CompassOutlined, AlertOutlined, FlagOutlined, IdcardOutlined,
  CustomerServiceOutlined, SolutionOutlined, StarOutlined, TeamOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { useAuth } from '../providers/AuthProvider';
import NotPermissionPage from '../pages/NotPermissionPage';

const { Header, Sider, Content } = Layout;

// --- Cấu hình menu theo role ---
const ADMIN_MENU = [
  { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' },
  { key: '/users', icon: <UserOutlined />, label: 'Người dùng' },
  { key: '/seller-applications', icon: <FolderOpenOutlined />, label: 'Đơn đối tác' },
  { type: 'divider' },
  {
    key: 'marketplace-group', icon: <ShopOutlined />, label: 'Chợ đặc sản',
    children: [
      { key: '/admin/shops', icon: <ShopOutlined />, label: 'Cửa hàng' },
      { key: '/admin/products', icon: <ShoppingOutlined />, label: 'Sản phẩm' },
      { key: '/local-specialties', icon: <GiftOutlined />, label: 'Đặc sản' },
    ],
  },
  {
    key: 'content-group', icon: <EnvironmentOutlined />, label: 'Nội dung',
    children: [
      { key: '/attractions', icon: <EnvironmentOutlined />, label: 'Điểm du lịch' },
      { key: '/events', icon: <CalendarOutlined />, label: 'Lễ hội' },
      { key: '/exhibits', icon: <CompassOutlined />, label: 'Không gian & Hiện vật' },
      { key: '/cultural-arts', icon: <HeartOutlined />, label: 'Văn hóa nghệ thuật' },
      { key: '/blogs', icon: <FileTextOutlined />, label: 'Blog' },
    ],
  },
  {
    key: 'partner-group', icon: <IdcardOutlined />, label: 'Đối tác & Dịch vụ',
    children: [
      { key: '/services', icon: <CustomerServiceOutlined />, label: 'Cơ sở Dịch vụ' },
      { key: '/guides', icon: <IdcardOutlined />, label: 'Hướng dẫn viên' },
      { key: '/bookings', icon: <SolutionOutlined />, label: 'Lịch hẹn & Đặt chỗ' },
      { key: '/partner-reviews', icon: <StarOutlined />, label: 'Đánh giá HDV & DV' },
    ],
  },
  {
    key: 'community-group', icon: <TeamOutlined />, label: 'Cộng đồng',
    children: [
      { key: '/community', label: 'Kiểm duyệt' },
      { key: '/community/users', label: 'Thành viên' },
      { key: '/community/rewards', label: 'Huy hiệu & Voucher' },
      { key: '/community/settings', label: 'Từ khoá & QR' },
    ],
  },
  { type: 'divider' },
  { key: '/reviews', icon: <MessageOutlined />, label: 'Đánh giá' },
  { key: '/reports', icon: <FlagOutlined />, label: 'Báo cáo vi phạm' },
  { key: '/alerts', icon: <AlertOutlined />, label: 'Cảnh báo toàn trang' },
  { type: 'divider' },
  {
    key: 'config-group', icon: <AppstoreOutlined />, label: 'Cấu hình',
    children: [
      { key: '/languages', icon: <GlobalOutlined />, label: 'Ngôn ngữ' },
      { key: '/types', icon: <AppstoreOutlined />, label: 'Loại địa điểm' },
      { key: '/categories', icon: <FolderOpenOutlined />, label: 'Danh mục' },
      { key: '/units', icon: <AppstoreOutlined />, label: 'Đơn vị tính' },
    ],
  },
];

const SELLER_MENU = [
  { key: '/', icon: <BarChartOutlined />, label: 'Tổng quan' },
  { type: 'divider' },
  { key: '/my-shop', icon: <ShopOutlined />, label: 'Cửa hàng của tôi' },
  { key: '/my-products', icon: <ShoppingOutlined />, label: 'Sản phẩm' },
  { key: '/my-reviews', icon: <MessageOutlined />, label: 'Đánh giá' },
];

// Helper: tìm openKeys từ pathname
function getOpenKeys(pathname: string, menu: any[]): string[] {
  for (const item of menu) {
    if (item.children) {
      if (item.children.some((c: any) => pathname === c.key || pathname.startsWith(c.key + '/'))) {
        return [item.key];
      }
    }
  }
  return [];
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading, logout } = useAuth();

  const menuItems = user?.role?.name === 'Seller' ? SELLER_MENU : ADMIN_MENU;
  const openKeys = getOpenKeys(location.pathname, menuItems);

  useEffect(() => {
    if (!isLoading && !user) navigate('/login');
  }, [user, isLoading, navigate]);

  if (isLoading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <Spin size="large" />
    </div>
  );
  if (!user) return null;
  if (user?.role?.name === 'User') return <NotPermissionPage />;

  const userMenuItems = [
    {
      key: 'info',
      label: (
        <div style={{ padding: '4px 0', minWidth: 160 }}>
          <div style={{ fontWeight: 600 }}>{user?.username || user?.email}</div>
          <div style={{ color: '#888', fontSize: 12 }}>{user?.role?.name}</div>
        </div>
      ),
      disabled: true,
    },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true, onClick: logout },
  ];

  const avatarLetter = (user?.username || user?.email || 'U').charAt(0).toUpperCase();
  const isSeller = user?.role?.name === 'Seller';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="lg"
        collapsedWidth={isMobile ? 0 : 64}
        onBreakpoint={(broken) => { setCollapsed(broken); setIsMobile(broken); }}
        theme="light"
        width={220}
        style={{
          boxShadow: '2px 0 8px rgba(0,0,0,0.06)',
          zIndex: 10,
          position: isMobile ? 'fixed' : 'relative',
          height: isMobile ? '100vh' : 'auto',
        }}
      >
        {/* Logo */}
        <div style={{
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? 0 : '0 20px',
          borderBottom: '1px solid #f0f0f0',
          gap: 10,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: 6,
            background: 'linear-gradient(135deg, #f97316, #ef4444)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 800, fontSize: 14, flexShrink: 0,
          }}>HT</div>
          {!collapsed && (
            <span style={{ fontWeight: 700, fontSize: 15, color: '#1a1a1a' }}>
              {isSeller ? 'Seller Hub' : 'Admin Panel'}
            </span>
          )}
        </div>

        {/* Menu */}
        <div style={{ overflow: 'auto', height: 'calc(100vh - 56px)' }}>
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            defaultOpenKeys={openKeys}
            onClick={({ key }) => { navigate(key); if (isMobile) setCollapsed(true); }}
            items={menuItems as any}
            style={{ border: 'none', paddingTop: 8 }}
          />
        </div>
      </Sider>

      {/* Mobile overlay */}
      {isMobile && !collapsed && (
        <div
          onClick={() => setCollapsed(true)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9 }}
        />
      )}

      <Layout style={{ marginLeft: isMobile ? 0 : undefined }}>
        {/* Header */}
        <Header style={{
          padding: '0 16px',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,21,41,.06)',
          height: 56,
          position: 'sticky',
          top: 0,
          zIndex: 8,
        }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 40, height: 40 }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <Button type="text" style={{ padding: '4px 8px', height: 'auto', display: 'flex', alignItems: 'center', gap: 8, borderRadius: 8 }}>
                <Avatar size={30} style={{ background: isSeller ? '#f97316' : '#1890ff', fontWeight: 700, fontSize: 13 }}>
                  {avatarLetter}
                </Avatar>
                <span style={{ fontSize: 13, fontWeight: 500, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.username || user?.email}
                </span>
              </Button>
            </Dropdown>
          </div>
        </Header>

        {/* Content */}
        <Content style={{
          margin: '16px',
          padding: '20px 24px',
          minHeight: 'calc(100vh - 88px)',
          background: '#fff',
          borderRadius: 8,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
