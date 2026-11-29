import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Descriptions,
  Drawer,
  Image,
  Input,
  Modal,
  Segmented,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EnvironmentOutlined,
  ExportOutlined,
  EyeOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { KindTag } from '../../components/Phase7Tags';
import {
  SERVICE_KINDS,
  SITE_URL,
  errorMessage,
  formatDateTime,
  vnd,
  type PagedResponse,
} from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

interface ServiceRow {
  id: string;
  kind: string;
  name: string;
  slug: string;
  description: string;
  policies?: string | null;
  languages: string[];
  phone: string;
  email?: string | null;
  website?: string | null;
  district?: string | null;
  address: string;
  lat?: number | null;
  lng?: number | null;
  price_min: number;
  price_max: number;
  rating_avg: number;
  reviews_count: number;
  cover_image?: string | null;
  gallery: string[];
  amenities: string[];
  room_types: { name?: string; price?: number; capacity?: number }[];
  opening_hours?: string | null;
  is_verified: boolean;
  is_active: boolean;
  owner?: { id: string; username?: string | null; email?: string | null; phoneNumber?: string | null } | null;
  pending_bookings: number;
  created_at: string;
}

type StatusFilter = 'all' | 'active' | 'hidden' | 'unverified';

export default function ServiceProviderList() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [rows, setRows] = useState<ServiceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [kindCounts, setKindCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ServiceRow | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Ẩn cơ sở → hỏi lý do để gửi kèm thông báo cho chủ cơ sở
  const [hideTarget, setHideTarget] = useState<ServiceRow | null>(null);
  const [hideReason, setHideReason] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/services', {
        params: { page, limit: pageSize, kind, status, q: query || undefined },
      })) as PagedResponse<ServiceRow> & { kind_counts?: Record<string, number> };
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
        setKindCounts(res.kind_counts || {});
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải danh sách cơ sở dịch vụ'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, kind, status, query]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const patch = async (record: ServiceRow, body: Record<string, unknown>, okText: string) => {
    setSavingId(record.id);
    try {
      const res: any = await axiosClient.patch(`/admin/services/${record.id}`, body);
      if (res.success) {
        message.success(okText);
        setRows((list) => list.map((r) => (r.id === record.id ? { ...r, ...body } : r)));
        setSelected((s) => (s && s.id === record.id ? { ...s, ...body } : s));
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    } finally {
      setSavingId(null);
    }
  };

  const toggleActive = (record: ServiceRow) => {
    if (record.is_active) {
      setHideReason('');
      setHideTarget(record);
    } else {
      patch(record, { is_active: true }, 'Đã hiển thị cơ sở trên website');
    }
  };

  const confirmHide = async () => {
    if (!hideTarget) return;
    await patch(hideTarget, { is_active: false, reason: hideReason.trim() || undefined }, 'Đã ẩn cơ sở');
    setHideTarget(null);
  };

  const totalAll = Object.values(kindCounts).reduce((a, b) => a + b, 0);

  const columns: ColumnsType<ServiceRow> = [
    {
      title: 'Cơ sở dịch vụ',
      key: 'name',
      render: (_, r) => (
        <Space size={12}>
          {r.cover_image ? (
            <Image src={r.cover_image} width={56} height={56} style={{ objectFit: 'cover', borderRadius: 8 }} preview={false} />
          ) : (
            <div style={{ width: 56, height: 56, borderRadius: 8, background: '#f5f5f5' }} />
          )}
          <div>
            <Space size={6}>
              <Text strong>{r.name}</Text>
              {r.is_verified && (
                <Tooltip title="Đã xác thực">
                  <SafetyCertificateOutlined style={{ color: '#13c2c2' }} />
                </Tooltip>
              )}
            </Space>
            <div style={{ fontSize: 12, color: '#888' }}>
              <EnvironmentOutlined /> {r.district || r.address}
            </div>
            {r.owner && <div style={{ fontSize: 12, color: '#888' }}>Chủ: {r.owner.username || r.owner.email}</div>}
          </div>
        </Space>
      ),
    },
    { title: 'Loại', dataIndex: 'kind', width: 120, render: (k: string) => <KindTag kind={k} /> },
    {
      title: 'Giá',
      key: 'price',
      width: 170,
      render: (_, r) =>
        r.price_max > r.price_min ? `${vnd(r.price_min)} – ${vnd(r.price_max)}` : vnd(r.price_min),
    },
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
      title: 'Chờ xử lý',
      dataIndex: 'pending_bookings',
      width: 100,
      align: 'center',
      render: (n: number) => (n > 0 ? <Badge count={n} color="orange" /> : <Text type="secondary">0</Text>),
    },
    {
      title: 'Xác thực',
      key: 'is_verified',
      width: 90,
      render: (_, r) => (
        <Switch
          size="small"
          checked={r.is_verified}
          loading={savingId === r.id}
          onChange={(v) => patch(r, { is_verified: v }, v ? 'Đã xác thực cơ sở' : 'Đã bỏ xác thực')}
        />
      ),
    },
    {
      title: 'Hiển thị',
      key: 'is_active',
      width: 90,
      render: (_, r) => (
        <Switch size="small" checked={r.is_active} loading={savingId === r.id} onChange={() => toggleActive(r)} />
      ),
    },
    {
      title: '',
      key: 'action',
      width: 90,
      render: (_, r) => (
        <Space size={0}>
          <Tooltip title="Chi tiết">
            <Button type="text" icon={<EyeOutlined />} onClick={() => setSelected(r)} />
          </Tooltip>
          <Tooltip title="Mở trên website">
            <Button type="text" icon={<ExportOutlined />} href={`${SITE_URL}/vi/services/${r.slug}`} target="_blank" />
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
            Cơ sở dịch vụ
          </Title>
          <Text type="secondary">Lưu trú, ăn uống, di chuyển, tour và dịch vụ thiết yếu. Cơ sở mới được tạo khi duyệt hồ sơ đối tác.</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={kind}
          onChange={(k) => {
            setKind(k);
            setPage(1);
          }}
          items={[
            { key: 'all', label: `Tất cả (${totalAll})` },
            ...Object.entries(SERVICE_KINDS).map(([k, v]) => ({
              key: k,
              label: `${v.icon} ${v.label} (${kindCounts[k] || 0})`,
            })),
          ]}
        />
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Tên, khu vực, địa chỉ hoặc SĐT..."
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
              { value: 'unverified', label: 'Chưa xác thực' },
            ]}
          />
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 1000 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} cơ sở`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>

      <Drawer
        title={selected?.name}
        open={!!selected}
        onClose={() => setSelected(null)}
        width={640}
        extra={
          selected && (
            <Button icon={<ExportOutlined />} href={`${SITE_URL}/vi/services/${selected.slug}`} target="_blank">
              Xem trên website
            </Button>
          )
        }
      >
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {selected.cover_image && (
              <Image src={selected.cover_image} style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 8 }} />
            )}
            {selected.gallery.length > 0 && (
              <Image.PreviewGroup>
                <Space wrap>
                  {selected.gallery.map((src) => (
                    <Image key={src} src={src} width={72} height={72} style={{ objectFit: 'cover', borderRadius: 6 }} />
                  ))}
                </Space>
              </Image.PreviewGroup>
            )}

            <Space wrap>
              <KindTag kind={selected.kind} />
              <Tag color={selected.is_active ? 'green' : 'default'}>{selected.is_active ? 'Đang hiển thị' : 'Đang ẩn'}</Tag>
              <Tag color={selected.is_verified ? 'cyan' : 'orange'}>{selected.is_verified ? 'Đã xác thực' : 'Chưa xác thực'}</Tag>
              {selected.languages.map((l) => (
                <Tag key={l}>{l.toUpperCase()}</Tag>
              ))}
            </Space>

            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label="Địa chỉ">
                {selected.address}
                {selected.district ? ` (${selected.district})` : ''}
                {selected.lat && selected.lng && (
                  <div>
                    <a href={`https://www.google.com/maps?q=${selected.lat},${selected.lng}`} target="_blank" rel="noreferrer">
                      Xem bản đồ
                    </a>
                  </div>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Điện thoại">{selected.phone}</Descriptions.Item>
              <Descriptions.Item label="Email">{selected.email || '—'}</Descriptions.Item>
              <Descriptions.Item label="Website">
                {selected.website ? (
                  <a href={selected.website} target="_blank" rel="noreferrer">
                    {selected.website}
                  </a>
                ) : (
                  '—'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Chủ cơ sở">
                {selected.owner ? (
                  <>
                    {selected.owner.username || '—'}
                    <div style={{ fontSize: 12, color: '#888' }}>
                      {[selected.owner.email, selected.owner.phoneNumber].filter(Boolean).join(' · ')}
                    </div>
                  </>
                ) : (
                  <Text type="secondary">Chưa gắn tài khoản</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Giá">
                {selected.price_max > selected.price_min
                  ? `${vnd(selected.price_min)} – ${vnd(selected.price_max)}`
                  : vnd(selected.price_min)}
              </Descriptions.Item>
              <Descriptions.Item label="Giờ mở cửa">{selected.opening_hours || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">{formatDateTime(selected.created_at)}</Descriptions.Item>
            </Descriptions>

            {selected.room_types.length > 0 && (
              <div>
                <Text strong>Loại phòng / gói</Text>
                <Table
                  size="small"
                  style={{ marginTop: 8 }}
                  pagination={false}
                  rowKey={(_, i) => String(i)}
                  dataSource={selected.room_types}
                  columns={[
                    { title: 'Tên', dataIndex: 'name' },
                    { title: 'Sức chứa', dataIndex: 'capacity', width: 90, render: (v) => v || '—' },
                    { title: 'Giá', dataIndex: 'price', width: 140, render: (v) => vnd(v) },
                  ]}
                />
              </div>
            )}

            {selected.amenities.length > 0 && (
              <div>
                <Text strong>Tiện ích</Text>
                <div style={{ marginTop: 8 }}>
                  {selected.amenities.map((a) => (
                    <Tag key={a}>{a}</Tag>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Text strong>Giới thiệu</Text>
              <Paragraph style={{ whiteSpace: 'pre-line', marginTop: 8 }}>
                {selected.description || <Text type="secondary">Chưa có mô tả</Text>}
              </Paragraph>
            </div>
            {selected.policies && (
              <div>
                <Text strong>Chính sách</Text>
                <Paragraph style={{ whiteSpace: 'pre-line', marginTop: 8 }}>{selected.policies}</Paragraph>
              </div>
            )}
          </Space>
        )}
      </Drawer>

      <Modal
        title={`Ẩn "${hideTarget?.name}" khỏi website?`}
        open={!!hideTarget}
        onCancel={() => setHideTarget(null)}
        onOk={confirmHide}
        okText="Ẩn cơ sở"
        okButtonProps={{ danger: true, loading: !!hideTarget && savingId === hideTarget.id }}
        cancelText="Huỷ"
      >
        <Paragraph type="secondary">Chủ cơ sở sẽ nhận thông báo. Lý do (không bắt buộc) được gửi kèm.</Paragraph>
        <Input.TextArea
          rows={3}
          maxLength={500}
          showCount
          value={hideReason}
          onChange={(e) => setHideReason(e.target.value)}
          placeholder="VD: Thông tin liên hệ không chính xác, nhiều phản ánh từ du khách..."
        />
      </Modal>
    </div>
  );
}
