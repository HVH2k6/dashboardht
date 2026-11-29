import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Skeleton, Empty } from 'antd';
import {
  ShopOutlined,
  EyeOutlined,
  StarOutlined,
  ShoppingCartOutlined,
  RiseOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Column } from '@ant-design/plots';
import axiosClient from '../../api/axiosClient';

export default function MyDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res: any = await axiosClient.get('/seller/stats');
      if (res?.success) {
        setStats(res.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div>
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4].map((i) => (
            <Col key={i} xs={24} sm={12} lg={6}>
              <Card><Skeleton active /></Card>
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  if (!stats) {
    return (
      <Card>
        <Empty description="Không thể tải dữ liệu dashboard" />
      </Card>
    );
  }

  const topProductsColumns = [
    {
      title: '#',
      key: 'rank',
      render: (_: any, __: any, index: number) => <span style={{ fontWeight: 'bold', color: '#999' }}>#{index + 1}</span>,
      width: 50,
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'image',
      key: 'image',
      render: (img: string) => (
        <img src={img} alt="product" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 4 }} />
      ),
      width: 80,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price),
      width: 150,
    },
    {
      title: 'Lượt xem',
      dataIndex: 'views',
      key: 'views',
      render: (views: number) => (
        <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
          <EyeOutlined /> {views}
        </span>
      ),
      width: 120,
    },
  ];

  const reviewColumns = [
    {
      title: 'Khách hàng',
      dataIndex: 'user',
      key: 'user',
      render: (user: any) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {user.avatar ? (
            <img src={user.avatar} alt={user.username} style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <UserOutlined style={{ fontSize: 24, color: '#ccc' }} />
          )}
          <span>{user.username}</span>
        </div>
      ),
    },
    {
      title: 'Đánh giá',
      dataIndex: 'rating',
      key: 'rating',
      render: (rating: number) => (
        <div>
          {'⭐'.repeat(rating)}
          <span style={{ marginLeft: 8, color: '#999' }}>({rating}/5)</span>
        </div>
      ),
      width: 150,
    },
    {
      title: 'Nội dung',
      dataIndex: 'comment',
      key: 'comment',
      ellipsis: true,
      render: (comment: string | null) => comment || <span style={{ color: '#ccc' }}>Không có nhận xét</span>,
    },
    {
      title: 'Ngày',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
      width: 120,
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>Dashboard Cửa hàng</h2>

      {/* Stats Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Lượt xem cửa hàng"
              value={stats.shop.views}
              prefix={<EyeOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Sản phẩm đang bán"
              value={stats.products.active}
              prefix={<ShopOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
              suffix={<span style={{ fontSize: 14, color: '#999' }}>/ {stats.products.total}</span>}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Đánh giá trung bình"
              value={stats.shop.rating}
              precision={1}
              prefix={<StarOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14' }}
              suffix={<span style={{ fontSize: 14, color: '#999' }}>/ 5.0</span>}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Sản phẩm nổi bật"
              value={stats.products.featured}
              prefix={<RiseOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Additional Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Thống kê sản phẩm" size="small">
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              <span>Tổng sản phẩm</span>
              <strong>{stats.products.total}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              <span>Đang hoạt động</span>
              <strong style={{ color: '#52c41a' }}>{stats.products.active}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              <span>Hết hàng</span>
              <strong style={{ color: '#ff4d4f' }}>{stats.products.total - stats.products.active}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span>Tổng lượt xem sản phẩm</span>
              <strong style={{ color: '#1890ff' }}>{stats.products.total_views.toLocaleString()}</strong>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Đánh giá & Phản hồi" size="small">
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              <span>Tổng số đánh giá</span>
              <strong>{stats.shop.total_reviews}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
              <span>Điểm trung bình</span>
              <strong style={{ color: '#faad14' }}>⭐ {stats.shop.rating.toFixed(1)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span>Ngày tham gia</span>
              <strong>{new Date(stats.shop.created_at).toLocaleDateString('vi-VN')}</strong>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Top Products */}
      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card title="🔥 Top sản phẩm xem nhiều nhất" size="small">
            {stats.top_viewed_products && stats.top_viewed_products.length > 0 ? (
              <Table
                dataSource={stats.top_viewed_products}
                columns={topProductsColumns}
                rowKey="id"
                pagination={false}
                size="small"
              />
            ) : (
              <Empty description="Chưa có sản phẩm" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>

        {/* Recent Reviews */}
        <Col xs={24}>
          <Card title="💬 Đánh giá gần đây" size="small">
            {stats.recent_reviews && stats.recent_reviews.length > 0 ? (
              <Table
                dataSource={stats.recent_reviews}
                columns={reviewColumns}
                rowKey="id"
                pagination={false}
                size="small"
              />
            ) : (
              <Empty description="Chưa có đánh giá" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
