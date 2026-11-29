import { useCallback, useEffect, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExportOutlined, EyeOutlined, LockOutlined, ReloadOutlined, StarOutlined, UnlockOutlined, UserOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { SITE_URL, errorMessage, formatDateTime, type PagedResponse } from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

type Filter = 'banned' | 'top_points' | 'reported';

interface MemberRow {
  id: string;
  username?: string | null;
  email?: string | null;
  avatar?: string | null;
  points: number;
  community_banned_until?: string | null;
  community_ban_reason?: string | null;
  reports_against?: number;
}

interface MemberDetail extends MemberRow {
  createdAt: string;
  stats: { posts: number; comments: number; questions: number; answers: number; hidden: number; reports_against: number; checkins: number };
  transactions: { id: string; amount: number; reason: string; note?: string | null; created_at: string }[];
}

const TX_LABEL: Record<string, string> = { check_in: 'Check-in', badge: 'Nhận huy hiệu', voucher_redeem: 'Đổi voucher', admin_adjust: 'Admin điều chỉnh' };
const BAN_OPTIONS = [
  { value: 1, label: '1 ngày' },
  { value: 3, label: '3 ngày' },
  { value: 7, label: '7 ngày' },
  { value: 30, label: '30 ngày' },
  { value: 3650, label: 'Vĩnh viễn (10 năm)' },
];

const isBanned = (u: { community_banned_until?: string | null }) => !!u.community_banned_until && new Date(u.community_banned_until) > new Date();

export default function CommunityUsersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [filter, setFilter] = useState<Filter>('banned');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [banTarget, setBanTarget] = useState<MemberRow | null>(null);
  const [pointsTarget, setPointsTarget] = useState<MemberRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [banForm] = Form.useForm();
  const [pointsForm] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/community/users', { params: { filter, page, limit: 20, q: query || undefined } })) as PagedResponse<MemberRow>;
      if (res.success) {
        setRows(res.data);
        setTotal(res.total ?? res.data.length);
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải danh sách'));
    } finally {
      setLoading(false);
    }
  }, [filter, page, query]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  if (!isAdmin) return <NotPermissionPage />;

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setDetail({ id } as MemberDetail);
    try {
      const res: any = await axiosClient.get(`/admin/community/users/${id}`);
      if (res.success) setDetail(res.data);
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải hồ sơ'));
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>, ok: string) => {
    setSaving(true);
    try {
      const res: any = await axiosClient.patch(`/admin/community/users/${id}`, body);
      if (res.success) {
        message.success(ok);
        fetchData();
        if (detail?.id === id) openDetail(id);
        return true;
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    } finally {
      setSaving(false);
    }
    return false;
  };

  const submitBan = async () => {
    const values = await banForm.validateFields();
    if (banTarget && (await patch(banTarget.id, { ban_days: values.days, reason: values.reason }, 'Đã khoá đăng bài'))) setBanTarget(null);
  };

  const submitPoints = async () => {
    const values = await pointsForm.validateFields();
    if (pointsTarget && (await patch(pointsTarget.id, { points_adjust: values.amount, note: values.note }, 'Đã điều chỉnh điểm'))) setPointsTarget(null);
  };

  const unban = (u: MemberRow) =>
    Modal.confirm({
      title: `Mở khoá cho ${u.username || u.email}?`,
      content: 'Thành viên sẽ đăng bài và bình luận lại được, và nhận thông báo.',
      okText: 'Mở khoá',
      cancelText: 'Huỷ',
      onOk: () => patch(u.id, { ban_days: 0 }, 'Đã mở khoá'),
    });

  const actionButtons = (u: MemberRow) => (
    <Space size={4} wrap>
      {isBanned(u) ? (
        <Button size="small" icon={<UnlockOutlined />} onClick={() => unban(u)}>
          Mở khoá
        </Button>
      ) : (
        <Button
          size="small"
          danger
          icon={<LockOutlined />}
          onClick={() => {
            banForm.setFieldsValue({ days: 7, reason: '' });
            setBanTarget(u);
          }}
        >
          Khoá
        </Button>
      )}
      <Button
        size="small"
        icon={<StarOutlined />}
        onClick={() => {
          pointsForm.setFieldsValue({ amount: undefined, note: '' });
          setPointsTarget(u);
        }}
      >
        Điểm
      </Button>
    </Space>
  );

  const columns: ColumnsType<MemberRow> = [
    {
      title: 'Thành viên',
      key: 'user',
      render: (_, u) => (
        <Space>
          <Avatar src={u.avatar || undefined} icon={<UserOutlined />} />
          <div>
            <Text strong>{u.username || '—'}</Text>
            <div style={{ fontSize: 12, color: '#888' }}>{u.email}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Điểm', dataIndex: 'points', width: 90, render: (v: number) => <Text strong>{v ?? 0}</Text> },
    ...(filter === 'reported'
      ? [{ title: 'Lượt bị báo cáo', dataIndex: 'reports_against', width: 130, render: (v: number) => <Tag color="red">{v}</Tag> }]
      : []),
    {
      title: 'Trạng thái',
      key: 'ban',
      width: 260,
      render: (_, u) =>
        isBanned(u) ? (
          <div>
            <Tag color="red" icon={<LockOutlined />}>
              Khoá đến {formatDateTime(u.community_banned_until)}
            </Tag>
            {u.community_ban_reason && <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{u.community_ban_reason}</div>}
          </div>
        ) : (
          <Tag color="green">Hoạt động</Tag>
        ),
    },
    {
      title: '',
      key: 'action',
      width: 230,
      render: (_, u) => (
        <Space size={4} wrap>
          {actionButtons(u)}
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => openDetail(u.id)}>
            Hồ sơ
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Thành viên cộng đồng
          </Title>
          <Text type="secondary">Khoá đăng bài / bình luận / hỏi đáp có thời hạn, điều chỉnh điểm thưởng. Thành viên nhận thông báo cho mỗi thay đổi.</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented
            value={filter}
            onChange={(v) => {
              setFilter(v as Filter);
              setPage(1);
            }}
            options={[
              { value: 'banned', label: 'Đang bị khoá' },
              { value: 'reported', label: 'Bị báo cáo nhiều' },
              { value: 'top_points', label: 'Nhiều điểm nhất' },
            ]}
          />
          {filter !== 'reported' && (
            <Input.Search
              placeholder="Tên hoặc email..."
              allowClear
              style={{ width: 260 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onSearch={(v) => {
                setQuery(v.trim());
                setPage(1);
              }}
            />
          )}
        </Space>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>
          Muốn khoá một thành viên chưa có trong danh sách: mở bài viết / bình luận của họ ở trang Kiểm duyệt cộng đồng rồi bấm "Khoá tác giả".
        </Paragraph>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 900 }}
          pagination={{ current: page, pageSize: 20, total, onChange: setPage, showTotal: (t) => `Tổng ${t} thành viên` }}
        />
      </Card>

      <Drawer
        title={detail?.username || 'Hồ sơ thành viên'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={620}
        extra={detail && !detailLoading && detail.stats && actionButtons(detail)}
      >
        {detailLoading || !detail?.stats ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Space>
              <Avatar size={56} src={detail.avatar || undefined} icon={<UserOutlined />} />
              <div>
                <Text strong style={{ fontSize: 16 }}>
                  {detail.username}
                </Text>
                <div style={{ color: '#888' }}>{detail.email}</div>
                <a href={`${SITE_URL}/vi/community/users/${detail.id}`} target="_blank" rel="noreferrer">
                  Trang cá nhân <ExportOutlined />
                </a>
              </div>
            </Space>
            {isBanned(detail) && (
              <Tag color="red" icon={<LockOutlined />}>
                Khoá đến {formatDateTime(detail.community_banned_until)} {detail.community_ban_reason ? `· ${detail.community_ban_reason}` : ''}
              </Tag>
            )}
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Điểm">{detail.points}</Descriptions.Item>
              <Descriptions.Item label="Tham gia">{formatDateTime(detail.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="Bài viết">{detail.stats.posts}</Descriptions.Item>
              <Descriptions.Item label="Bình luận">{detail.stats.comments}</Descriptions.Item>
              <Descriptions.Item label="Câu hỏi">{detail.stats.questions}</Descriptions.Item>
              <Descriptions.Item label="Câu trả lời">{detail.stats.answers}</Descriptions.Item>
              <Descriptions.Item label="Check-in">{detail.stats.checkins}</Descriptions.Item>
              <Descriptions.Item label="Đang ẩn / chờ duyệt">{detail.stats.hidden}</Descriptions.Item>
              <Descriptions.Item label="Lượt báo cáo bài viết" span={2}>
                {detail.stats.reports_against}
              </Descriptions.Item>
            </Descriptions>
            <div>
              <Text strong>Lịch sử điểm gần đây</Text>
              <Table
                size="small"
                style={{ marginTop: 8 }}
                rowKey="id"
                pagination={false}
                dataSource={detail.transactions}
                columns={[
                  { title: 'Thời gian', dataIndex: 'created_at', render: (v: string) => formatDateTime(v) },
                  { title: 'Lý do', dataIndex: 'reason', render: (v: string, r) => `${TX_LABEL[v] || v}${r.note ? ` · ${r.note}` : ''}` },
                  {
                    title: 'Điểm',
                    dataIndex: 'amount',
                    align: 'right',
                    render: (v: number) => <Text type={v > 0 ? 'success' : 'danger'}>{v > 0 ? `+${v}` : v}</Text>,
                  },
                ]}
              />
            </div>
          </Space>
        )}
      </Drawer>

      <Modal
        title={`Khoá đăng bài: ${banTarget?.username || banTarget?.email || ''}`}
        open={!!banTarget}
        onCancel={() => setBanTarget(null)}
        onOk={submitBan}
        okText="Khoá"
        okButtonProps={{ danger: true, loading: saving }}
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Paragraph type="secondary">Thành viên vẫn đăng nhập và xem được, nhưng không thể đăng bài, bình luận, hỏi đáp hay check-in.</Paragraph>
        <Form form={banForm} layout="vertical">
          <Form.Item name="days" label="Thời hạn" rules={[{ required: true }]}>
            <Select options={BAN_OPTIONS} />
          </Form.Item>
          <Form.Item name="reason" label="Lý do (gửi cho thành viên)">
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="VD: Đăng nội dung quảng cáo nhiều lần" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`Điều chỉnh điểm: ${pointsTarget?.username || pointsTarget?.email || ''}`}
        open={!!pointsTarget}
        onCancel={() => setPointsTarget(null)}
        onOk={submitPoints}
        okText="Lưu"
        okButtonProps={{ loading: saving }}
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Paragraph type="secondary">Điểm hiện có: {pointsTarget?.points ?? 0}. Nhập số âm để trừ điểm (không được trừ quá số điểm hiện có).</Paragraph>
        <Form form={pointsForm} layout="vertical">
          <Form.Item
            name="amount"
            label="Số điểm cộng / trừ"
            rules={[
              { required: true, message: 'Nhập số điểm' },
              { validator: (_, v) => (v === 0 ? Promise.reject(new Error('Số điểm phải khác 0')) : Promise.resolve()) },
            ]}
          >
            <InputNumber style={{ width: '100%' }} min={-100000} max={100000} placeholder="VD: 50 hoặc -20" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input maxLength={200} placeholder="VD: Bù điểm check-in lỗi ngày 20/11" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
