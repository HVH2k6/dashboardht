import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Col, Row, Spin, Statistic } from 'antd';
import {
  UserOutlined,
  FolderOpenOutlined,
  ShopOutlined,
  ShoppingOutlined,
  EnvironmentOutlined,
  CustomerServiceOutlined,
  SolutionOutlined,
  FlagOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';

type StatKey =
  | 'users'
  | 'pendingApplications'
  | 'shops'
  | 'products'
  | 'attractions'
  | 'services'
  | 'bookings'
  | 'pendingReports';

type Stats = Partial<Record<StatKey, number>>;

/* eslint-disable @typescript-eslint/no-explicit-any */
const STAT_SOURCES: { key: StatKey; url: string; pick: (res: any) => number | undefined }[] = [
  { key: 'users', url: '/admin/users?page=1&limit=1', pick: (r) => r?.pagination?.total },
  { key: 'pendingApplications', url: '/admin/partner-applications?status=pending&limit=1', pick: (r) => r?.total },
  { key: 'shops', url: '/admin/shops?page=1&limit=1', pick: (r) => r?.total },
  { key: 'products', url: '/admin/products?page=1&limit=1', pick: (r) => r?.total },
  { key: 'attractions', url: '/attractions', pick: (r) => (Array.isArray(r?.data) ? r.data.length : undefined) },
  { key: 'services', url: '/admin/services?limit=1', pick: (r) => r?.total },
  { key: 'bookings', url: '/admin/bookings?limit=1', pick: (r) => r?.total },
  { key: 'pendingReports', url: '/admin/reports?status=pending', pick: (r) => r?.pending_count ?? r?.data?.length },
];
/* eslint-enable @typescript-eslint/no-explicit-any */

const CARDS: { key: StatKey; title: string; icon: ReactNode; to: string; color: string }[] = [
  { key: 'users', title: 'Người dùng', icon: <UserOutlined />, to: '/users', color: '#1677ff' },
  { key: 'pendingApplications', title: 'Hồ sơ đối tác chờ duyệt', icon: <FolderOpenOutlined />, to: '/seller-applications', color: '#fa8c16' },
  { key: 'pendingReports', title: 'Báo cáo vi phạm chờ xử lý', icon: <FlagOutlined />, to: '/reports', color: '#f5222d' },
  { key: 'bookings', title: 'Lịch hẹn & đặt chỗ', icon: <SolutionOutlined />, to: '/bookings', color: '#722ed1' },
  { key: 'attractions', title: 'Điểm du lịch', icon: <EnvironmentOutlined />, to: '/attractions', color: '#13c2c2' },
  { key: 'services', title: 'Cơ sở dịch vụ', icon: <CustomerServiceOutlined />, to: '/services', color: '#2f54eb' },
  { key: 'shops', title: 'Cửa hàng', icon: <ShopOutlined />, to: '/admin/shops', color: '#52c41a' },
  { key: 'products', title: 'Sản phẩm', icon: <ShoppingOutlined />, to: '/admin/products', color: '#eb2f96' },
];

export default function DashboardOverview() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSeller = user?.role?.name === 'Seller';
  const isAdmin = user?.role?.name === 'Admin';
  const [stats, setStats] = useState<Stats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSeller) {
      navigate('/my-dashboard', { replace: true });
    }
  }, [isSeller, navigate]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    Promise.allSettled(STAT_SOURCES.map((s) => axiosClient.get(s.url))).then((results) => {
      if (cancelled) return;
      const next: Stats = {};
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          const value = STAT_SOURCES[i].pick(r.value);
          if (typeof value === 'number') next[STAT_SOURCES[i].key] = value;
        }
      });
      setStats(next);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (isSeller) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spin /></div>;
  }

  return (
    <div>
      <h2 style={{ marginBottom: 4 }}>Chào mừng trở lại 👋</h2>
      <p style={{ color: '#888', marginBottom: 24 }}>Hệ thống quản trị Hà Tĩnh Travel — {user?.role?.name}</p>

      {isAdmin && (
        <Row gutter={[16, 16]}>
          {CARDS.map((c) => (
            <Col key={c.key} xs={24} sm={12} lg={6}>
              <Card hoverable onClick={() => navigate(c.to)} loading={loading}>
                <Statistic
                  title={c.title}
                  value={stats[c.key] ?? '—'}
                  prefix={<span style={{ color: c.color }}>{c.icon}</span>}
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
