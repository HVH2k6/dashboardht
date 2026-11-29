import { useCallback, useEffect, useState } from 'react';
import { Avatar, Button, Card, Popconfirm, Rate, Segmented, Space, Table, Tabs, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, ExportOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { SITE_URL, errorMessage, formatDateTime, type PagedResponse } from '../../utils/phase7';

const { Title, Text } = Typography;

type ReviewType = 'guide' | 'service';

interface ReviewRow {
  id: string;
  rating: number;
  comment?: string | null;
  created_at: string;
  user?: { id: string; username?: string | null; email?: string | null; avatar?: string | null };
  target: { id: string; name: string; slug: string };
  booking_code?: string | null;
}

export default function PartnerReviewPage() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [type, setType] = useState<ReviewType>('guide');
  const [maxRating, setMaxRating] = useState<'all' | '2'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/partner-reviews', {
        params: { type, page, limit: pageSize, max_rating: maxRating === 'all' ? undefined : maxRating },
      })) as PagedResponse<ReviewRow>;
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải đánh giá'));
    } finally {
      setLoading(false);
    }
  }, [type, page, pageSize, maxRating]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      const res: any = await axiosClient.delete(`/admin/partner-reviews/${type}/${id}`);
      if (res.success) {
        message.success('Đã xoá đánh giá và cập nhật điểm trung bình');
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể xoá'));
    } finally {
      setDeletingId(null);
    }
  };

  const columns: ColumnsType<ReviewRow> = [
    {
      title: 'Người đánh giá',
      key: 'user',
      width: 220,
      render: (_, r) => (
        <Space>
          <Avatar src={r.user?.avatar || undefined} icon={<UserOutlined />} />
          <div>
            <Text strong>{r.user?.username || 'Du khách'}</Text>
            <div style={{ fontSize: 12, color: '#888' }}>{r.user?.email}</div>
          </div>
        </Space>
      ),
    },
    {
      title: type === 'guide' ? 'Hướng dẫn viên' : 'Cơ sở dịch vụ',
      key: 'target',
      width: 220,
      render: (_, r) => (
        <div>
          <a href={`${SITE_URL}/vi/${type === 'guide' ? 'guides' : 'services'}/${r.target.slug}`} target="_blank" rel="noreferrer">
            {r.target.name} <ExportOutlined style={{ fontSize: 11 }} />
          </a>
          {r.booking_code && (
            <div>
              <Text code style={{ fontSize: 12 }}>
                {r.booking_code}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Đánh giá',
      key: 'review',
      render: (_, r) => (
        <div>
          <Rate disabled value={r.rating} style={{ fontSize: 13 }} />
          <div style={{ whiteSpace: 'pre-line', marginTop: 4 }}>
            {r.comment || <Text type="secondary">Không có nhận xét</Text>}
          </div>
        </div>
      ),
    },
    { title: 'Thời gian', dataIndex: 'created_at', width: 140, render: (v: string) => formatDateTime(v) },
    {
      title: '',
      key: 'action',
      width: 60,
      render: (_, r) => (
        <Popconfirm
          title="Xoá đánh giá này?"
          description="Điểm trung bình sẽ được tính lại. Không hoàn tác được."
          okText="Xoá"
          okButtonProps={{ danger: true }}
          cancelText="Huỷ"
          onConfirm={() => remove(r.id)}
        >
          <Button type="text" danger icon={<DeleteOutlined />} loading={deletingId === r.id} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Đánh giá HDV & dịch vụ
          </Title>
          <Text type="secondary">Đánh giá sau chuyến đi của du khách. Xoá đánh giá vi phạm (spam, xúc phạm, sai sự thật).</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={type}
          onChange={(k) => {
            setType(k as ReviewType);
            setPage(1);
            setRows([]);
          }}
          items={[
            { key: 'guide', label: 'Hướng dẫn viên' },
            { key: 'service', label: 'Cơ sở dịch vụ' },
          ]}
        />
        <Segmented
          style={{ marginBottom: 16 }}
          value={maxRating}
          onChange={(v) => {
            setMaxRating(v as 'all' | '2');
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: '2', label: 'Từ 2 sao trở xuống' },
          ]}
        />
        <Table
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 900 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} đánh giá`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>
    </div>
  );
}
