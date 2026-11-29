import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Drawer,
  Image,
  Input,
  List,
  Popconfirm,
  Segmented,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CompassOutlined,
  EyeOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  IdcardOutlined,
  ReloadOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { KindTag } from '../../components/Phase7Tags';
import { LANGUAGE_NAMES, errorMessage, formatDateTime, vnd, type PagedResponse } from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

interface DocumentLink {
  name: string;
  type: string;
  size: number;
  url: string | null;
}

interface Application {
  id: string;
  type?: string | null;
  shop_name: string;
  phone_number: string;
  description?: string | null;
  documents: unknown;
  document_links: DocumentLink[];
  status?: string | null;
  rejection_reason?: string | null;
  service_kind?: string | null;
  guide_languages?: string[] | null;
  guide_card_number?: string | null;
  guide_card_type?: string | null;
  guide_areas?: string[] | null;
  guide_specialties?: string[] | null;
  experience_years?: number | null;
  daily_rate: number;
  half_day_rate: number;
  bio?: string | null;
  business_address?: string | null;
  created_at: string;
  user?: { id: string; username?: string | null; email?: string | null; phoneNumber?: string | null } | null;
}

const TYPES: Record<string, { label: string; color: string; icon: ReactNode }> = {
  service: { label: 'Cơ sở dịch vụ', color: 'purple', icon: <CompassOutlined /> },
  guide: { label: 'Hướng dẫn viên', color: 'cyan', icon: <IdcardOutlined /> },
  shop: { label: 'Cửa hàng đặc sản', color: 'blue', icon: <ShopOutlined /> },
};

const STATUSES: Record<string, { label: string; color: string }> = {
  pending: { label: 'Chờ duyệt', color: 'orange' },
  approved: { label: 'Đã duyệt', color: 'green' },
  rejected: { label: 'Từ chối', color: 'red' },
};

function TypeTag({ type }: { type?: string | null }) {
  const t = TYPES[type || 'shop'] || TYPES.shop;
  return (
    <Tag color={t.color} icon={t.icon}>
      {t.label}
    </Tag>
  );
}

function StatusTag({ status }: { status?: string | null }) {
  const s = STATUSES[status || 'pending'] || { label: status, color: 'default' };
  return <Tag color={s.color}>{s.label}</Tag>;
}

// Hồ sơ cũ (trước form 4 bước) lưu ảnh giấy tờ dạng object { id_front, id_back, ... }
const LEGACY_DOC_LABELS: Record<string, string> = {
  id_front: 'CCCD mặt trước',
  id_back: 'CCCD mặt sau',
  guide_card_front: 'Thẻ hướng dẫn viên',
  business_license: 'Giấy phép kinh doanh',
};

function legacyDocuments(documents: unknown): DocumentLink[] {
  if (!documents || typeof documents !== 'object' || Array.isArray(documents)) return [];
  const d = documents as Record<string, unknown>;
  return Object.entries(LEGACY_DOC_LABELS)
    .filter(([key]) => typeof d[key] === 'string' && /^https?:\/\//.test(d[key] as string))
    .map(([key, label]) => ({ name: label, type: 'image/*', size: 0, url: d[key] as string }));
}

const formatSize = (bytes: number) => (bytes > 0 ? `${(bytes / 1024 / 1024).toFixed(bytes > 1024 * 1024 ? 1 : 2)} MB` : '');

export default function SellerApplicationList() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [type, setType] = useState('all');
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<Application | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/partner-applications', {
        params: { type, status, page, limit: pageSize },
      })) as PagedResponse<Application> & { status_counts?: Record<string, number> };
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
        setStatusCounts(res.status_counts || {});
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải hồ sơ đăng ký'));
    } finally {
      setLoading(false);
    }
  }, [type, status, page, pageSize]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const decide = async (decision: 'approved' | 'rejected') => {
    if (!selected) return;
    if (decision === 'rejected' && !rejectionReason.trim()) {
      message.warning('Vui lòng nhập lý do từ chối');
      return;
    }
    setSubmitting(true);
    try {
      const res: any = await axiosClient.put(`/admin/partner-applications/${selected.id}`, {
        status: decision,
        rejection_reason: decision === 'rejected' ? rejectionReason.trim() : null,
      });
      if (res.success) {
        message.success(res.message || 'Đã cập nhật hồ sơ');
        setSelected(null);
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật hồ sơ'));
    } finally {
      setSubmitting(false);
    }
  };

  const open = (record: Application) => {
    setRejectionReason('');
    setSelected(record);
  };

  const allCount = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const columns: ColumnsType<Application> = [
    { title: 'Loại', key: 'type', width: 170, render: (_, r) => <TypeTag type={r.type} /> },
    {
      title: 'Tên đối tác',
      key: 'name',
      render: (_, r) => (
        <div>
          <Text strong>{r.shop_name}</Text>
          {r.business_address && <div style={{ fontSize: 12, color: '#888' }}>{r.business_address}</div>}
          {r.type === 'service' && r.service_kind && <KindTag kind={r.service_kind} />}
        </div>
      ),
    },
    {
      title: 'Tài khoản',
      key: 'user',
      render: (_, r) => (
        <div>
          <div>{r.user?.username || '—'}</div>
          <div style={{ fontSize: 12, color: '#888' }}>{r.user?.email}</div>
        </div>
      ),
    },
    { title: 'Điện thoại', dataIndex: 'phone_number', width: 130 },
    {
      title: 'Giấy tờ',
      key: 'docs',
      width: 90,
      align: 'center',
      render: (_, r) => {
        const n = r.document_links.length || legacyDocuments(r.documents).length;
        return n > 0 ? <Tag>{n} tệp</Tag> : <Text type="secondary">0</Text>;
      },
    },
    { title: 'Ngày nộp', dataIndex: 'created_at', width: 140, render: (v: string) => formatDateTime(v) },
    { title: 'Trạng thái', dataIndex: 'status', width: 110, render: (s: string) => <StatusTag status={s} /> },
    {
      title: '',
      key: 'action',
      width: 110,
      render: (_, r) => (
        <Button type={r.status === 'pending' ? 'primary' : 'default'} ghost={r.status === 'pending'} size="small" icon={<EyeOutlined />} onClick={() => open(r)}>
          {r.status === 'pending' ? 'Xét duyệt' : 'Xem'}
        </Button>
      ),
    },
  ];

  const docs = selected ? (selected.document_links.length ? selected.document_links : legacyDocuments(selected.documents)) : [];
  const imageDocs = docs.filter((d) => d.url && d.type.startsWith('image'));
  const otherDocs = docs.filter((d) => !d.url || !d.type.startsWith('image'));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Hồ sơ đăng ký đối tác
          </Title>
          <Text type="secondary">
            Duyệt hồ sơ sẽ tự tạo cửa hàng / cơ sở dịch vụ / hồ sơ HDV công khai, cấp quyền Seller và gửi thông báo.
          </Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={type}
          onChange={(k) => {
            setType(k);
            setPage(1);
          }}
          items={[
            { key: 'all', label: 'Tất cả' },
            { key: 'service', label: 'Cơ sở dịch vụ' },
            { key: 'guide', label: 'Hướng dẫn viên' },
            { key: 'shop', label: 'Cửa hàng đặc sản' },
          ]}
        />
        <Segmented
          style={{ marginBottom: 16 }}
          value={status}
          onChange={(v) => {
            setStatus(String(v));
            setPage(1);
          }}
          options={[
            { value: 'pending', label: `Chờ duyệt (${statusCounts.pending || 0})` },
            { value: 'approved', label: `Đã duyệt (${statusCounts.approved || 0})` },
            { value: 'rejected', label: `Từ chối (${statusCounts.rejected || 0})` },
            { value: 'all', label: `Tất cả (${allCount})` },
          ]}
        />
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
            showTotal: (t) => `Tổng ${t} hồ sơ`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>

      <Drawer
        title={selected?.shop_name}
        open={!!selected}
        onClose={() => setSelected(null)}
        width={720}
        footer={
          selected?.status === 'pending' && (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input.TextArea
                rows={2}
                maxLength={500}
                placeholder="Lý do từ chối (bắt buộc khi từ chối, được gửi cho người đăng ký)"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
              <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
                <Button danger icon={<CloseCircleOutlined />} loading={submitting} onClick={() => decide('rejected')}>
                  Từ chối
                </Button>
                <Popconfirm
                  title="Duyệt hồ sơ này?"
                  description="Thông tin sẽ xuất hiện công khai trên website ngay sau khi duyệt."
                  okText="Duyệt"
                  cancelText="Huỷ"
                  onConfirm={() => decide('approved')}
                >
                  <Button type="primary" icon={<CheckCircleOutlined />} loading={submitting} style={{ background: '#52c41a' }}>
                    Duyệt & kích hoạt
                  </Button>
                </Popconfirm>
              </Space>
            </Space>
          )
        }
      >
        {selected && (
          <Space direction="vertical" size={20} style={{ width: '100%' }}>
            <Space wrap>
              <TypeTag type={selected.type} />
              <StatusTag status={selected.status} />
            </Space>

            {selected.status === 'rejected' && (
              <Alert type="error" showIcon message="Lý do từ chối" description={selected.rejection_reason || 'Không ghi rõ'} />
            )}

            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Người đăng ký" span={2}>
                {selected.user?.username || '—'}
                <div style={{ fontSize: 12, color: '#888' }}>
                  {[selected.user?.email, selected.user?.phoneNumber].filter(Boolean).join(' · ')}
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="SĐT liên hệ">{selected.phone_number}</Descriptions.Item>
              <Descriptions.Item label="Ngày nộp">{formatDateTime(selected.created_at)}</Descriptions.Item>
              {selected.business_address && (
                <Descriptions.Item label="Địa chỉ" span={2}>
                  {selected.business_address}
                </Descriptions.Item>
              )}

              {selected.type === 'service' && (
                <Descriptions.Item label="Loại dịch vụ" span={2}>
                  <KindTag kind={selected.service_kind || 'stay'} />
                </Descriptions.Item>
              )}

              {selected.type === 'guide' && (
                <>
                  <Descriptions.Item label="Số thẻ HDV">
                    <Text code>{selected.guide_card_number || '—'}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Loại thẻ">{selected.guide_card_type || 'Nội địa'}</Descriptions.Item>
                  <Descriptions.Item label="Kinh nghiệm">{selected.experience_years || 1} năm</Descriptions.Item>
                  <Descriptions.Item label="Giá">
                    {vnd(selected.daily_rate)} / ngày
                    {selected.half_day_rate > 0 && <div>{vnd(selected.half_day_rate)} / nửa ngày</div>}
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngôn ngữ" span={2}>
                    {(selected.guide_languages || []).map((l) => (
                      <Tag key={l} color="geekblue">
                        {LANGUAGE_NAMES[l] || l}
                      </Tag>
                    ))}
                  </Descriptions.Item>
                  <Descriptions.Item label="Khu vực" span={2}>
                    {(selected.guide_areas || []).map((a) => <Tag key={a}>{a}</Tag>)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Chủ đề" span={2}>
                    {(selected.guide_specialties || []).map((s) => <Tag key={s}>{s}</Tag>)}
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>

            {(selected.bio || selected.description) && (
              <div>
                <Text strong>Giới thiệu</Text>
                <Paragraph style={{ whiteSpace: 'pre-line', marginTop: 8, marginBottom: 0 }}>
                  {selected.bio || selected.description}
                </Paragraph>
              </div>
            )}

            <div>
              <Text strong>Giấy tờ đính kèm</Text>
              {docs.length === 0 && (
                <div style={{ marginTop: 8 }}>
                  <Text type="secondary">Không có tệp đính kèm.</Text>
                </div>
              )}
              {imageDocs.length > 0 && (
                <Image.PreviewGroup>
                  <Space wrap style={{ marginTop: 8 }}>
                    {imageDocs.map((d, i) => (
                      <div key={i} style={{ textAlign: 'center' }}>
                        <Image src={d.url!} width={150} height={110} style={{ objectFit: 'cover', borderRadius: 6, border: '1px solid #eee' }} />
                        <div style={{ fontSize: 12, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.name}
                        </div>
                      </div>
                    ))}
                  </Space>
                </Image.PreviewGroup>
              )}
              {otherDocs.length > 0 && (
                <List
                  size="small"
                  style={{ marginTop: 8 }}
                  dataSource={otherDocs}
                  renderItem={(d) => (
                    <List.Item>
                      <Space>
                        {d.type.startsWith('image') ? (
                          <FileImageOutlined style={{ color: '#1677ff' }} />
                        ) : (
                          <FilePdfOutlined style={{ color: '#cf1322' }} />
                        )}
                        {d.url ? (
                          <a href={d.url} target="_blank" rel="noreferrer">
                            {d.name}
                          </a>
                        ) : (
                          <Text type="secondary">{d.name} (không tạo được link xem)</Text>
                        )}
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {formatSize(d.size)}
                        </Text>
                      </Space>
                    </List.Item>
                  )}
                />
              )}
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
}
