import { useCallback, useEffect, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Descriptions,
  Drawer,
  Empty,
  Input,
  List,
  Modal,
  Rate,
  Segmented,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarOutlined,
  EditOutlined,
  ExportOutlined,
  EyeOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { BookingStatusTag } from '../../components/Phase7Tags';
import GuideEditModal, { type GuideProfileValues } from './GuideEditModal';
import {
  GUIDE_SESSIONS,
  LANGUAGE_NAMES,
  SITE_URL,
  errorMessage,
  formatDate,
  formatDateTime,
  vnd,
  type PagedResponse,
} from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

interface GuideRow {
  id: string;
  slug: string;
  full_name: string;
  avatar_url?: string | null;
  profile_avatar_url?: string | null;
  account_avatar_url?: string | null;
  phone: string;
  email?: string | null;
  card_number?: string | null;
  card_type?: string | null;
  languages: string[];
  areas: string[];
  specialties: string[];
  bio?: string | null;
  experience_years: number;
  daily_rate: number;
  half_day_rate: number;
  rating_avg: number;
  reviews_count: number;
  is_verified: boolean;
  is_active: boolean;
  user?: { username?: string | null; email?: string | null } | null;
  pending_bookings: number;
  created_at: string;
}

interface GuideDetail {
  availabilities: { date: string; morning_busy: boolean; afternoon_busy: boolean; all_day_busy: boolean; notes?: string | null }[];
  bookings: { id: string; booking_code: string; customer_name: string; tour_date: string; session: string; group_size: number; total_price: number; status: string }[];
  reviews: { id: string; rating: number; comment?: string | null; created_at: string; user?: { username?: string | null } }[];
}

type StatusFilter = 'all' | 'active' | 'hidden' | 'unverified';

const busyLabel = (a: GuideDetail['availabilities'][number]) =>
  a.all_day_busy || (a.morning_busy && a.afternoon_busy) ? 'Cả ngày' : a.morning_busy ? 'Sáng' : a.afternoon_busy ? 'Chiều' : 'Rảnh';

export default function GuideList() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [rows, setRows] = useState<GuideRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const [selected, setSelected] = useState<GuideRow | null>(null);
  const [detail, setDetail] = useState<GuideDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editing, setEditing] = useState<GuideRow | null>(null);
  const [hideTarget, setHideTarget] = useState<GuideRow | null>(null);
  const [hideReason, setHideReason] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/guides', {
        params: { page, limit: pageSize, status, q: query || undefined },
      })) as PagedResponse<GuideRow>;
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải danh sách hướng dẫn viên'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status, query]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const openDetail = async (record: GuideRow) => {
    setSelected(record);
    setDetail(null);
    setLoadingDetail(true);
    try {
      const res: any = await axiosClient.get(`/admin/guides/${record.id}`);
      if (res.success) setDetail(res.data);
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải lịch của HDV'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const patch = async (record: GuideRow, body: Record<string, unknown>, okText: string) => {
    setSavingId(record.id);
    try {
      const res: any = await axiosClient.patch(`/admin/guides/${record.id}`, body);
      if (res.success) {
        message.success(okText);
        const changes = { is_active: body.is_active, is_verified: body.is_verified };
        const apply = (r: GuideRow) => ({
          ...r,
          ...(typeof changes.is_active === 'boolean' ? { is_active: changes.is_active } : {}),
          ...(typeof changes.is_verified === 'boolean' ? { is_verified: changes.is_verified } : {}),
        });
        setRows((list) => list.map((r) => (r.id === record.id ? apply(r) : r)));
        setSelected((s) => (s && s.id === record.id ? apply(s) : s));
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    } finally {
      setSavingId(null);
    }
  };

  // Cập nhật bảng và ngăn chi tiết sau khi sửa hồ sơ, không cần tải lại
  const applyProfile = (id: string, v: GuideProfileValues) => {
    const apply = (r: GuideRow): GuideRow =>
      r.id !== id
        ? r
        : {
            ...r,
            ...v,
            email: v.email || null,
            card_number: v.card_number || null,
            card_type: v.card_type || null,
            bio: v.bio || null,
            profile_avatar_url: v.avatar_url || null,
            avatar_url: v.avatar_url || r.account_avatar_url || null,
          };
    setRows((list) => list.map(apply));
    setSelected((s) => (s ? apply(s) : s));
  };

  const toggleActive = (record: GuideRow) => {
    if (record.is_active) {
      setHideReason('');
      setHideTarget(record);
    } else {
      patch(record, { is_active: true }, 'Đã hiển thị hồ sơ HDV');
    }
  };

  const columns: ColumnsType<GuideRow> = [
    {
      title: 'Hướng dẫn viên',
      key: 'guide',
      render: (_, r) => (
        <Space size={12}>
          <Avatar src={r.avatar_url || undefined} size={44} icon={<UserOutlined />} />
          <div>
            <Space size={6}>
              <Text strong>{r.full_name}</Text>
              {r.is_verified && (
                <Tooltip title="Đã xác thực thẻ">
                  <SafetyCertificateOutlined style={{ color: '#13c2c2' }} />
                </Tooltip>
              )}
            </Space>
            <div style={{ fontSize: 12, color: '#888' }}>{r.phone}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'Thẻ HDV',
      key: 'card',
      width: 170,
      render: (_, r) => (
        <div>
          <Text code>{r.card_number || '—'}</Text>
          <div>
            <Tag color={r.card_type?.includes('Quốc tế') ? 'purple' : 'blue'} style={{ marginTop: 4 }}>
              {r.card_type || 'Nội địa'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Ngôn ngữ',
      key: 'languages',
      render: (_, r) => (
        <Space size={[4, 4]} wrap>
          {r.languages.map((l) => (
            <Tag key={l} color="geekblue">
              {LANGUAGE_NAMES[l] || l}
            </Tag>
          ))}
        </Space>
      ),
    },
    { title: 'Giá / ngày', dataIndex: 'daily_rate', width: 130, render: (v: number) => vnd(v) },
    {
      title: 'Đánh giá',
      key: 'rating',
      width: 110,
      render: (_, r) =>
        r.reviews_count > 0 ? (
          <span>
            <b style={{ color: '#faad14' }}>★ {r.rating_avg.toFixed(1)}</b>{' '}
            <span style={{ color: '#888', fontSize: 12 }}>({r.reviews_count})</span>
          </span>
        ) : (
          <Text type="secondary">Chưa có</Text>
        ),
    },
    {
      title: 'Chờ xác nhận',
      dataIndex: 'pending_bookings',
      width: 110,
      align: 'center',
      render: (n: number) => (n > 0 ? <Badge count={n} color="orange" /> : <Text type="secondary">0</Text>),
    },
    {
      title: 'Xác thực thẻ',
      key: 'is_verified',
      width: 100,
      render: (_, r) => (
        <Switch
          size="small"
          checked={r.is_verified}
          loading={savingId === r.id}
          onChange={(v) => patch(r, { is_verified: v }, v ? 'Đã xác thực thẻ HDV' : 'Đã bỏ xác thực')}
        />
      ),
    },
    {
      title: 'Hiển thị',
      key: 'is_active',
      width: 90,
      render: (_, r) => <Switch size="small" checked={r.is_active} loading={savingId === r.id} onChange={() => toggleActive(r)} />,
    },
    {
      title: '',
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Tooltip title="Sửa hồ sơ & ảnh">
            <Button type="text" icon={<EditOutlined />} onClick={() => setEditing(r)} />
          </Tooltip>
          <Tooltip title="Hồ sơ & lịch">
            <Button type="text" icon={<EyeOutlined />} onClick={() => openDetail(r)} />
          </Tooltip>
          <Tooltip title="Mở trên website">
            <Button type="text" icon={<ExportOutlined />} href={`${SITE_URL}/vi/guides/${r.slug}`} target="_blank" />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Hướng dẫn viên
          </Title>
          <Text type="secondary">Thẻ hành nghề, ngôn ngữ, giá và lịch bận. Hồ sơ HDV được tạo khi duyệt hồ sơ đối tác.</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Tên, số thẻ, SĐT hoặc email..."
            allowClear
            style={{ width: 300 }}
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
              setStatus(v as StatusFilter);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'active', label: 'Đang hiển thị' },
              { value: 'hidden', label: 'Đang ẩn' },
              { value: 'unverified', label: 'Chưa xác thực thẻ' },
            ]}
          />
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 1100 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} hướng dẫn viên`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>

      <Drawer
        title={selected?.full_name}
        open={!!selected}
        onClose={() => setSelected(null)}
        width={680}
        extra={
          selected && (
            <Space>
              <Button type="primary" icon={<EditOutlined />} onClick={() => setEditing(selected)}>
                Sửa hồ sơ
              </Button>
              <Button icon={<ExportOutlined />} href={`${SITE_URL}/vi/guides/${selected.slug}`} target="_blank">
                Xem trên website
              </Button>
            </Space>
          )
        }
      >
        {selected && (
          <Space direction="vertical" size={20} style={{ width: '100%' }}>
            <Space size={16}>
              <Avatar src={selected.avatar_url || undefined} size={72} icon={<UserOutlined />} />
              <Space wrap>
                <Tag color={selected.is_active ? 'green' : 'default'}>{selected.is_active ? 'Đang hiển thị' : 'Đang ẩn'}</Tag>
                <Tag color={selected.is_verified ? 'cyan' : 'orange'}>{selected.is_verified ? 'Thẻ đã xác thực' : 'Thẻ chưa xác thực'}</Tag>
              </Space>
            </Space>

            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Số thẻ">
                <Text code>{selected.card_number || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Loại thẻ">{selected.card_type || 'Nội địa'}</Descriptions.Item>
              <Descriptions.Item label="Điện thoại">{selected.phone}</Descriptions.Item>
              <Descriptions.Item label="Email">{selected.email || selected.user?.email || '—'}</Descriptions.Item>
              <Descriptions.Item label="Giá cả ngày">{vnd(selected.daily_rate)}</Descriptions.Item>
              <Descriptions.Item label="Giá nửa ngày">{vnd(selected.half_day_rate)}</Descriptions.Item>
              <Descriptions.Item label="Kinh nghiệm">{selected.experience_years} năm</Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">{formatDateTime(selected.created_at)}</Descriptions.Item>
              <Descriptions.Item label="Ngôn ngữ" span={2}>
                {selected.languages.map((l) => (
                  <Tag key={l} color="geekblue">
                    {LANGUAGE_NAMES[l] || l}
                  </Tag>
                ))}
              </Descriptions.Item>
              <Descriptions.Item label="Khu vực" span={2}>
                {selected.areas.length ? selected.areas.map((a) => <Tag key={a}>{a}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Chủ đề" span={2}>
                {selected.specialties.length ? selected.specialties.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
            </Descriptions>

            {selected.bio && <Paragraph style={{ whiteSpace: 'pre-line', margin: 0 }}>{selected.bio}</Paragraph>}

            <Spin spinning={loadingDetail}>
              <Space direction="vertical" size={20} style={{ width: '100%' }}>
                <div>
                  <Text strong>
                    <CalendarOutlined /> Lịch bận 60 ngày tới
                  </Text>
                  <div style={{ marginTop: 8 }}>
                    {detail && detail.availabilities.length === 0 ? (
                      <Text type="secondary">Không có ngày bận.</Text>
                    ) : (
                      <Space size={[6, 6]} wrap>
                        {detail?.availabilities.map((a) => (
                          <Tooltip key={a.date} title={a.notes || undefined}>
                            <Tag color={busyLabel(a) === 'Cả ngày' ? 'red' : 'orange'}>
                              {formatDate(a.date)} · {busyLabel(a)}
                            </Tag>
                          </Tooltip>
                        ))}
                      </Space>
                    )}
                  </div>
                </div>

                <div>
                  <Text strong>Lịch hẹn gần đây</Text>
                  <Table
                    size="small"
                    style={{ marginTop: 8 }}
                    rowKey="id"
                    pagination={false}
                    dataSource={detail?.bookings || []}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có lịch hẹn" /> }}
                    columns={[
                      { title: 'Mã', dataIndex: 'booking_code', render: (v) => <Text code>{v}</Text> },
                      { title: 'Khách', dataIndex: 'customer_name' },
                      {
                        title: 'Ngày',
                        key: 'date',
                        render: (_, b) => `${formatDate(b.tour_date)} · ${GUIDE_SESSIONS[b.session] || b.session}`,
                      },
                      { title: 'Trạng thái', dataIndex: 'status', render: (s) => <BookingStatusTag status={s} /> },
                    ]}
                  />
                </div>

                <div>
                  <Text strong>Đánh giá gần đây</Text>
                  <List
                    style={{ marginTop: 8 }}
                    dataSource={detail?.reviews || []}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có đánh giá" /> }}
                    renderItem={(r) => (
                      <List.Item>
                        <List.Item.Meta
                          title={
                            <Space>
                              <Rate disabled value={r.rating} style={{ fontSize: 13 }} />
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {r.user?.username || 'Du khách'} · {formatDate(r.created_at)}
                              </Text>
                            </Space>
                          }
                          description={r.comment || <Text type="secondary">Không có nhận xét</Text>}
                        />
                      </List.Item>
                    )}
                  />
                </div>
              </Space>
            </Spin>
          </Space>
        )}
      </Drawer>

      <GuideEditModal guide={editing} onClose={() => setEditing(null)} onSaved={applyProfile} />

      <Modal
        title={`Ẩn hồ sơ "${hideTarget?.full_name}"?`}
        open={!!hideTarget}
        onCancel={() => setHideTarget(null)}
        onOk={async () => {
          if (!hideTarget) return;
          await patch(hideTarget, { is_active: false, reason: hideReason.trim() || undefined }, 'Đã ẩn hồ sơ HDV');
          setHideTarget(null);
        }}
        okText="Ẩn hồ sơ"
        okButtonProps={{ danger: true, loading: !!hideTarget && savingId === hideTarget.id }}
        cancelText="Huỷ"
      >
        <Paragraph type="secondary">HDV sẽ nhận thông báo. Lý do (không bắt buộc) được gửi kèm.</Paragraph>
        <Input.TextArea
          rows={3}
          maxLength={500}
          showCount
          value={hideReason}
          onChange={(e) => setHideReason(e.target.value)}
          placeholder="VD: Thẻ hành nghề hết hạn, nhiều phản ánh từ du khách..."
        />
      </Modal>
    </div>
  );
}
