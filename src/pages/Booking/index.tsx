import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Descriptions,
  Drawer,
  Input,
  Modal,
  Rate,
  Segmented,
  Space,
  Table,
  Tabs,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, ReloadOutlined, StopOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { KindTag, BookingStatusTag } from '../../components/Phase7Tags';
import {
  BOOKING_STATUS,
  GUIDE_SESSIONS,
  errorMessage,
  formatDate,
  formatDateTime,
  vnd,
  type PagedResponse,
} from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

type BookingType = 'guide' | 'service';

interface Review {
  rating: number;
  comment?: string | null;
}

interface GuideBooking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  tour_date: string;
  end_date?: string | null;
  session: string;
  itinerary_route?: string | null;
  group_size: number;
  notes?: string | null;
  total_price: number;
  status: string;
  rejection_reason?: string | null;
  cancellation_reason?: string | null;
  cancelled_by?: string | null;
  created_at: string;
  guide: { id: string; full_name: string; slug: string; phone: string };
  review?: Review | null;
}

interface ServiceBooking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  checkin_date: string;
  checkout_date?: string | null;
  adults_count: number;
  children_count: number;
  item_details?: { room_name?: string; nights?: number } | null;
  special_requests?: string | null;
  estimated_total: number;
  status: string;
  rejection_reason?: string | null;
  created_at: string;
  provider: { id: string; kind: string; phone: string; name: string };
  review?: Review | null;
}

type AnyBooking = GuideBooking | ServiceBooking;

const CANCELLED_BY: Record<string, string> = { customer: 'Du khách', guide: 'Hướng dẫn viên', admin: 'Ban quản trị' };
const STATUS_ORDER = ['pending', 'confirmed', 'completed', 'rejected', 'cancelled'];

const isGuideBooking = (b: AnyBooking): b is GuideBooking => 'guide' in b;

export default function BookingManagementPage() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [type, setType] = useState<BookingType>('guide');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [rows, setRows] = useState<AnyBooking[]>([]);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<AnyBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AnyBooking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/bookings', {
        params: { type, page, limit: pageSize, status: status === 'all' ? undefined : status, q: query || undefined },
      })) as PagedResponse<AnyBooking> & { status_counts?: Record<string, number> };
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
        setStatusCounts(res.status_counts || {});
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải danh sách đặt chỗ'));
    } finally {
      setLoading(false);
    }
  }, [type, page, pageSize, status, query]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      message.warning('Vui lòng nhập lý do huỷ');
      return;
    }
    setCancelling(true);
    try {
      const res: any = await axiosClient.patch(`/admin/bookings/${type}/${cancelTarget.id}`, {
        action: 'cancel',
        reason: cancelReason.trim(),
      });
      if (res.success) {
        message.success('Đã huỷ và gửi thông báo cho hai bên');
        setCancelTarget(null);
        setSelected(null);
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể huỷ'));
    } finally {
      setCancelling(false);
    }
  };

  const canCancel = (b: AnyBooking) => b.status === 'pending' || b.status === 'confirmed';
  const allCount = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const actionColumn = {
    title: '',
    key: 'action',
    width: 90,
    render: (_: unknown, b: AnyBooking) => (
      <Space size={0}>
        <Button type="text" icon={<EyeOutlined />} onClick={() => setSelected(b)} />
        {canCancel(b) && (
          <Button
            type="text"
            danger
            icon={<StopOutlined />}
            onClick={() => {
              setCancelReason('');
              setCancelTarget(b);
            }}
          />
        )}
      </Space>
    ),
  };

  const customerColumn = {
    title: 'Khách',
    key: 'customer',
    render: (_: unknown, b: AnyBooking) => (
      <div>
        <Text strong>{b.customer_name}</Text>
        <div style={{ fontSize: 12, color: '#888' }}>{[b.customer_phone, b.customer_email].filter(Boolean).join(' · ')}</div>
      </div>
    ),
  };

  const guideColumns: ColumnsType<GuideBooking> = [
    { title: 'Mã', dataIndex: 'booking_code', width: 130, render: (v: string) => <Text code>{v}</Text> },
    {
      title: 'Hướng dẫn viên',
      key: 'guide',
      render: (_, b) => (
        <div>
          <Text strong>{b.guide.full_name}</Text>
          <div style={{ fontSize: 12, color: '#888' }}>{b.guide.phone}</div>
        </div>
      ),
    },
    customerColumn,
    {
      title: 'Ngày tour',
      key: 'date',
      width: 160,
      render: (_, b) => (
        <div>
          {formatDate(b.tour_date)}
          {b.end_date && ` → ${formatDate(b.end_date)}`}
          <div style={{ fontSize: 12, color: '#888' }}>
            {GUIDE_SESSIONS[b.session] || b.session} · {b.group_size} khách
          </div>
        </div>
      ),
    },
    { title: 'Tạm tính', dataIndex: 'total_price', width: 130, render: (v: number) => vnd(v) },
    { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (s: string) => <BookingStatusTag status={s} /> },
    actionColumn,
  ];

  const serviceColumns: ColumnsType<ServiceBooking> = [
    { title: 'Mã', dataIndex: 'booking_code', width: 130, render: (v: string) => <Text code>{v}</Text> },
    {
      title: 'Cơ sở',
      key: 'provider',
      render: (_, b) => (
        <div>
          <Text strong>{b.provider.name}</Text>
          <div>
            <KindTag kind={b.provider.kind} />
          </div>
        </div>
      ),
    },
    customerColumn,
    {
      title: 'Thời gian',
      key: 'dates',
      width: 170,
      render: (_, b) => (
        <div>
          {formatDate(b.checkin_date)}
          {b.checkout_date && ` → ${formatDate(b.checkout_date)}`}
          <div style={{ fontSize: 12, color: '#888' }}>
            {b.adults_count} người lớn{b.children_count ? `, ${b.children_count} trẻ em` : ''}
          </div>
        </div>
      ),
    },
    { title: 'Tạm tính', dataIndex: 'estimated_total', width: 130, render: (v: number) => vnd(v) },
    { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (s: string) => <BookingStatusTag status={s} /> },
    actionColumn,
  ];

  const resetFilters = (nextType: BookingType) => {
    setType(nextType);
    setStatus('all');
    setPage(1);
    setRows([]);
  };

  const pagination = {
    current: page,
    pageSize,
    total,
    showSizeChanger: true,
    showTotal: (t: number) => `Tổng ${t} mục`,
    onChange: (p: number, s: number) => {
      setPage(p);
      setPageSize(s);
    },
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Lịch hẹn & đặt chỗ
          </Title>
          <Text type="secondary">
            HDV và chủ cơ sở tự xác nhận / từ chối. Admin theo dõi và chỉ can thiệp khi cần huỷ (khiếu nại, gian lận...).
          </Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={type}
          onChange={(k) => resetFilters(k as BookingType)}
          items={[
            { key: 'guide', label: 'Lịch hẹn hướng dẫn viên' },
            { key: 'service', label: 'Yêu cầu đặt dịch vụ' },
          ]}
        />
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder={type === 'guide' ? 'Mã, tên khách, SĐT hoặc tên HDV...' : 'Mã, tên khách, SĐT hoặc tên cơ sở...'}
            allowClear
            style={{ width: 320 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={(v) => {
              setQuery(v.trim());
              setPage(1);
            }}
          />
          <Segmented
            value={status}
            onChange={(v) => {
              setStatus(String(v));
              setPage(1);
            }}
            options={[
              { value: 'all', label: `Tất cả (${allCount})` },
              ...STATUS_ORDER.map((s) => ({ value: s, label: `${BOOKING_STATUS[s].label} (${statusCounts[s] || 0})` })),
            ]}
          />
        </Space>

        {type === 'guide' ? (
          <Table<GuideBooking>
            rowKey="id"
            columns={guideColumns}
            dataSource={rows as GuideBooking[]}
            loading={loading}
            scroll={{ x: 1000 }}
            pagination={pagination}
          />
        ) : (
          <Table<ServiceBooking>
            rowKey="id"
            columns={serviceColumns}
            dataSource={rows as ServiceBooking[]}
            loading={loading}
            scroll={{ x: 1000 }}
            pagination={pagination}
          />
        )}
      </Card>

      <Drawer
        title={selected ? `Mã ${selected.booking_code}` : ''}
        open={!!selected}
        onClose={() => setSelected(null)}
        width={600}
        extra={
          selected &&
          canCancel(selected) && (
            <Button
              danger
              icon={<StopOutlined />}
              onClick={() => {
                setCancelReason('');
                setCancelTarget(selected);
              }}
            >
              Huỷ
            </Button>
          )
        }
      >
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <BookingStatusTag status={selected.status} />
            <Descriptions bordered size="small" column={1}>
              {isGuideBooking(selected) ? (
                <>
                  <Descriptions.Item label="Hướng dẫn viên">
                    {selected.guide.full_name} · {selected.guide.phone}
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngày tour">
                    {formatDate(selected.tour_date)}
                    {selected.end_date && ` → ${formatDate(selected.end_date)}`} ·{' '}
                    {GUIDE_SESSIONS[selected.session] || selected.session}
                  </Descriptions.Item>
                  <Descriptions.Item label="Số khách">{selected.group_size}</Descriptions.Item>
                  <Descriptions.Item label="Lộ trình">{selected.itinerary_route || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Ghi chú">{selected.notes || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Tạm tính">{vnd(selected.total_price)}</Descriptions.Item>
                </>
              ) : (
                <>
                  <Descriptions.Item label="Cơ sở">
                    {selected.provider.name} · {selected.provider.phone}
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian">
                    {formatDate(selected.checkin_date)}
                    {selected.checkout_date && ` → ${formatDate(selected.checkout_date)}`}
                    {selected.item_details?.nights ? ` (${selected.item_details.nights} đêm)` : ''}
                  </Descriptions.Item>
                  {selected.item_details?.room_name && (
                    <Descriptions.Item label="Loại phòng / gói">{selected.item_details.room_name}</Descriptions.Item>
                  )}
                  <Descriptions.Item label="Số khách">
                    {selected.adults_count} người lớn{selected.children_count ? `, ${selected.children_count} trẻ em` : ''}
                  </Descriptions.Item>
                  <Descriptions.Item label="Yêu cầu riêng">{selected.special_requests || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Tạm tính">{vnd(selected.estimated_total)}</Descriptions.Item>
                </>
              )}
              <Descriptions.Item label="Khách">
                {selected.customer_name}
                <div style={{ fontSize: 12, color: '#888' }}>
                  {[selected.customer_phone, selected.customer_email].filter(Boolean).join(' · ')}
                </div>
              </Descriptions.Item>
              {selected.rejection_reason && (
                <Descriptions.Item label={selected.status === 'cancelled' && !isGuideBooking(selected) ? 'Lý do huỷ' : 'Lý do từ chối'}>
                  <Text type="danger">{selected.rejection_reason}</Text>
                </Descriptions.Item>
              )}
              {isGuideBooking(selected) && selected.cancellation_reason && (
                <Descriptions.Item label="Lý do huỷ">
                  <Text type="danger">{selected.cancellation_reason}</Text>
                  {selected.cancelled_by && (
                    <div style={{ fontSize: 12, color: '#888' }}>Huỷ bởi: {CANCELLED_BY[selected.cancelled_by] || selected.cancelled_by}</div>
                  )}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Tạo lúc">{formatDateTime(selected.created_at)}</Descriptions.Item>
            </Descriptions>

            {selected.review && (
              <Card size="small" title="Đánh giá của khách">
                <Rate disabled value={selected.review.rating} style={{ fontSize: 14 }} />
                <Paragraph style={{ marginTop: 8, marginBottom: 0 }}>
                  {selected.review.comment || <Text type="secondary">Không có nhận xét</Text>}
                </Paragraph>
              </Card>
            )}
          </Space>
        )}
      </Drawer>

      <Modal
        title={`Huỷ ${cancelTarget?.booking_code}?`}
        open={!!cancelTarget}
        onCancel={() => setCancelTarget(null)}
        onOk={confirmCancel}
        okText="Huỷ lịch"
        okButtonProps={{ danger: true, loading: cancelling }}
        cancelText="Đóng"
      >
        <Paragraph type="secondary">
          Du khách và {type === 'guide' ? 'hướng dẫn viên' : 'chủ cơ sở'} đều nhận thông báo kèm lý do. Không hoàn tác được.
        </Paragraph>
        <Input.TextArea
          rows={3}
          maxLength={500}
          showCount
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Lý do huỷ (bắt buộc)"
        />
      </Modal>
    </div>
  );
}
