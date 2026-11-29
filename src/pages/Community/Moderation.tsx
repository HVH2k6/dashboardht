import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Drawer,
  Image,
  Input,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  DeleteOutlined,
  ExportOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LockOutlined,
  PushpinOutlined,
  ReloadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { SITE_URL, errorMessage, formatDateTime, type PagedResponse } from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

type ContentType = 'post' | 'comment' | 'question' | 'answer';
type Status = 'pending_review' | 'published' | 'hidden' | 'deleted' | 'all';
type Action = 'approve' | 'hide' | 'delete' | 'feature' | 'unfeature';

interface Author {
  id: string;
  username?: string | null;
  email?: string | null;
  avatar?: string | null;
  community_banned_until?: string | null;
}

interface PendingReport {
  reason: string;
  message?: string | null;
  created_at: string;
  user?: { username?: string | null } | null;
}

interface ContentRow {
  id: string;
  title?: string | null;
  content: string;
  content_html?: string | null;
  status: string;
  reports_count: number;
  is_featured?: boolean;
  moderation_note?: string | null;
  created_at: string;
  user: Author;
  media?: { id: string; url: string; type: string }[];
  post?: { id: string; content: string };
  question?: { id: string; content: string };
  post_id?: string;
  question_id?: string;
  pending_reports: PendingReport[];
}

interface Stats {
  pending: { posts: number; comments: number; questions: number; answers: number; reports: number };
  last_7_days: { posts: number; comments: number; check_ins: number; voucher_redemptions: number };
  banned_users: number;
}

const TYPE_LABEL: Record<ContentType, string> = { post: 'Bài viết', comment: 'Bình luận', question: 'Câu hỏi', answer: 'Câu trả lời' };
const STATUS: Record<string, { label: string; color: string }> = {
  pending_review: { label: 'Chờ duyệt', color: 'orange' },
  published: { label: 'Đang hiển thị', color: 'green' },
  hidden: { label: 'Đã ẩn', color: 'default' },
  deleted: { label: 'Đã xoá', color: 'red' },
};
const REASON: Record<string, string> = {
  inappropriate: 'Không phù hợp',
  spam: 'Spam',
  harassment: 'Quấy rối',
  misinformation: 'Sai sự thật',
  other: 'Khác',
};

/** Link xem nội dung trên website. */
function publicLink(type: ContentType, row: ContentRow) {
  if (type === 'post') return `${SITE_URL}/vi/community/posts/${row.id}`;
  if (type === 'comment') return `${SITE_URL}/vi/community/posts/${row.post_id ?? row.post?.id}?comment=${row.id}`;
  if (type === 'question') return `${SITE_URL}/vi/community/questions/${row.id}`;
  return `${SITE_URL}/vi/community/questions/${row.question_id ?? row.question?.id}`;
}

export default function CommunityModerationPage() {
  const { user } = useAuth();
  const isAdmin = user?.role?.name === 'Admin';

  const [type, setType] = useState<ContentType>('post');
  const [status, setStatus] = useState<Status>('pending_review');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ContentRow | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  // Ẩn / xoá: hỏi lý do (gửi kèm thông báo cho tác giả)
  const [noteTarget, setNoteTarget] = useState<{ row: ContentRow; action: 'hide' | 'delete' } | null>(null);
  const [note, setNote] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      const res: any = await axiosClient.get('/admin/community/stats');
      if (res.success) setStats(res.data);
    } catch {
      /* số liệu tổng quan không bắt buộc */
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/admin/community/content', {
        params: { type, status, page, limit: pageSize, q: query || undefined },
      })) as PagedResponse<ContentRow> & { status_counts?: Record<string, number> };
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
        setCounts(res.status_counts || {});
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải nội dung'));
    } finally {
      setLoading(false);
    }
  }, [type, status, page, pageSize, query]);

  useEffect(() => {
    if (isAdmin) fetchData();
  }, [isAdmin, fetchData]);

  useEffect(() => {
    if (isAdmin) fetchStats();
  }, [isAdmin, fetchStats]);

  if (!isAdmin) return <NotPermissionPage />;

  const act = async (row: ContentRow, action: Action, actionNote?: string) => {
    setActing(row.id);
    try {
      const res: any = await axiosClient.patch(`/admin/community/content/${type}/${row.id}`, { action, note: actionNote || undefined });
      if (res.success) {
        message.success(
          { approve: 'Đã duyệt, nội dung hiển thị lại', hide: 'Đã ẩn nội dung', delete: 'Đã xoá nội dung', feature: 'Đã ghim bài viết', unfeature: 'Đã bỏ ghim' }[action],
        );
        setSelected(null);
        fetchData();
        fetchStats();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    } finally {
      setActing(null);
    }
  };

  const banAuthor = async (row: ContentRow) => {
    try {
      const res: any = await axiosClient.patch(`/admin/community/users/${row.user.id}`, {
        ban_days: 7,
        reason: `Vi phạm quy tắc cộng đồng (${TYPE_LABEL[type].toLowerCase()})`,
      });
      if (res.success) {
        message.success('Đã khoá tác giả 7 ngày');
        const until = res.data?.community_banned_until as string | undefined;
        setSelected((s) => (s ? { ...s, user: { ...s.user, community_banned_until: until } } : s));
        fetchData();
        fetchStats();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể khoá'));
    }
  };

  const confirmNote = async () => {
    if (!noteTarget) return;
    await act(noteTarget.row, noteTarget.action, note.trim());
    setNoteTarget(null);
  };

  const askNote = (row: ContentRow, action: 'hide' | 'delete') => {
    setNote('');
    setNoteTarget({ row, action });
  };

  const actions = (row: ContentRow, size: 'small' | 'middle' = 'small') => (
    <Space size={4} wrap>
      {row.status !== 'published' && row.status !== 'deleted' && (
        <Popconfirm title="Duyệt và hiển thị lại nội dung này?" okText="Duyệt" cancelText="Huỷ" onConfirm={() => act(row, 'approve')}>
          <Button size={size} type="primary" icon={<CheckCircleOutlined />} loading={acting === row.id} style={{ background: '#52c41a' }}>
            Duyệt
          </Button>
        </Popconfirm>
      )}
      {row.status !== 'hidden' && row.status !== 'deleted' && (
        <Button size={size} icon={<EyeInvisibleOutlined />} onClick={() => askNote(row, 'hide')}>
          Ẩn
        </Button>
      )}
      {row.status !== 'deleted' && (
        <Button size={size} danger icon={<DeleteOutlined />} onClick={() => askNote(row, 'delete')}>
          Xoá
        </Button>
      )}
      {type === 'post' && row.status === 'published' && (
        <Button size={size} icon={<PushpinOutlined />} onClick={() => act(row, row.is_featured ? 'unfeature' : 'feature')}>
          {row.is_featured ? 'Bỏ ghim' : 'Ghim'}
        </Button>
      )}
    </Space>
  );

  const columns: ColumnsType<ContentRow> = [
    {
      title: 'Tác giả',
      key: 'author',
      width: 200,
      render: (_, r) => (
        <Space>
          <Avatar src={r.user.avatar || undefined} icon={<UserOutlined />} />
          <div style={{ minWidth: 0 }}>
            <Text strong>{r.user.username || '—'}</Text>
            <div style={{ fontSize: 12, color: '#888' }}>{r.user.email}</div>
            {r.user.community_banned_until && new Date(r.user.community_banned_until) > new Date() && <Tag color="red">Đang bị khoá</Tag>}
          </div>
        </Space>
      ),
    },
    {
      title: 'Nội dung',
      key: 'content',
      render: (_, r) => (
        <div style={{ maxWidth: 520 }}>
          {r.title && <Text strong>{r.title}</Text>}
          <Paragraph ellipsis={{ rows: 3 }} style={{ margin: 0 }}>
            {r.content || <Text type="secondary">(Chỉ có ảnh)</Text>}
          </Paragraph>
          {r.media && r.media.length > 0 && (
            <Image.PreviewGroup>
              <Space size={4} style={{ marginTop: 4 }}>
                {r.media.slice(0, 4).map((m) => (
                  <Image key={m.id} src={m.url} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 4 }} />
                ))}
                {r.media.length > 4 && <Text type="secondary">+{r.media.length - 4}</Text>}
              </Space>
            </Image.PreviewGroup>
          )}
          {(r.post || r.question) && (
            <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
              ↳ {type === 'comment' ? 'Bài' : 'Câu hỏi'}: {(r.post || r.question)!.content.slice(0, 80)}
            </div>
          )}
          {r.moderation_note && <div style={{ fontSize: 12, color: '#d46b08', marginTop: 4 }}>{r.moderation_note}</div>}
        </div>
      ),
    },
    {
      title: 'Báo cáo',
      key: 'reports',
      width: 170,
      render: (_, r) =>
        r.reports_count > 0 ? (
          <Tooltip
            title={r.pending_reports.map((p, i) => (
              <div key={i}>
                • {REASON[p.reason] || p.reason}
                {p.message ? `: ${p.message}` : ''} ({p.user?.username || 'ẩn danh'})
              </div>
            ))}
          >
            <Badge count={r.reports_count} color="red" />
            <Space size={2} wrap style={{ marginLeft: 8 }}>
              {[...new Set(r.pending_reports.map((p) => p.reason))].map((reason) => (
                <Tag key={reason} style={{ margin: 0 }}>
                  {REASON[reason] || reason}
                </Tag>
              ))}
            </Space>
          </Tooltip>
        ) : (
          <Text type="secondary">0</Text>
        ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Tag color={STATUS[r.status]?.color}>{STATUS[r.status]?.label || r.status}</Tag>
          {r.is_featured && <Tag color="gold" icon={<PushpinOutlined />}>Đang ghim</Tag>}
        </Space>
      ),
    },
    { title: 'Thời gian', dataIndex: 'created_at', width: 130, render: (v: string) => formatDateTime(v) },
    {
      title: '',
      key: 'action',
      width: 260,
      render: (_, r) => (
        <Space direction="vertical" size={4}>
          {actions(r)}
          <Space size={0}>
            <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setSelected(r)}>
              Chi tiết
            </Button>
            {r.status !== 'deleted' && (
              <Button type="link" size="small" icon={<ExportOutlined />} href={publicLink(type, r)} target="_blank">
                Website
              </Button>
            )}
          </Space>
        </Space>
      ),
    },
  ];

  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
  const pendingOf = (t: ContentType) =>
    stats ? { post: stats.pending.posts, comment: stats.pending.comments, question: stats.pending.questions, answer: stats.pending.answers }[t] : 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Kiểm duyệt cộng đồng
          </Title>
          <Text type="secondary">
            Nội dung dính từ khoá cấm hoặc bị từ 3 người báo cáo sẽ tự chuyển "Chờ duyệt". Ẩn / xoá sẽ báo cho tác giả kèm lý do.
          </Text>
        </div>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            fetchData();
            fetchStats();
          }}
        >
          Làm mới
        </Button>
      </div>

      {stats && (
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="Đang chờ duyệt" value={stats.pending.posts + stats.pending.comments + stats.pending.questions + stats.pending.answers} valueStyle={{ color: '#d46b08' }} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="Báo cáo chưa xử lý" value={stats.pending.reports} valueStyle={{ color: '#cf1322' }} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="Bài viết / bình luận 7 ngày" value={`${stats.last_7_days.posts} / ${stats.last_7_days.comments}`} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card size="small">
              <Statistic title="Thành viên đang bị khoá" value={stats.banned_users} />
            </Card>
          </Col>
        </Row>
      )}

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={type}
          onChange={(k) => {
            setType(k as ContentType);
            setPage(1);
            setRows([]);
          }}
          items={(Object.keys(TYPE_LABEL) as ContentType[]).map((k) => ({
            key: k,
            label: (
              <Badge count={pendingOf(k)} size="small" offset={[10, -2]}>
                {TYPE_LABEL[k]}
              </Badge>
            ),
          }))}
        />
        <Space wrap style={{ marginBottom: 16 }}>
          <Segmented
            value={status}
            onChange={(v) => {
              setStatus(v as Status);
              setPage(1);
            }}
            options={[
              { value: 'pending_review', label: `Chờ duyệt (${counts.pending_review || 0})` },
              { value: 'published', label: `Đang hiển thị (${counts.published || 0})` },
              { value: 'hidden', label: `Đã ẩn (${counts.hidden || 0})` },
              { value: 'deleted', label: `Đã xoá (${counts.deleted || 0})` },
              { value: 'all', label: `Tất cả (${allCount})` },
            ]}
          />
          <Input.Search
            placeholder="Tìm trong nội dung..."
            allowClear
            style={{ width: 260 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={(v) => {
              setQuery(v.trim());
              setPage(1);
            }}
          />
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 1150 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} mục`,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      </Card>

      <Drawer title={selected ? `${TYPE_LABEL[type]} của ${selected.user.username || '—'}` : ''} open={!!selected} onClose={() => setSelected(null)} width={640} extra={selected && actions(selected, 'middle')}>
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Space wrap>
              <Tag color={STATUS[selected.status]?.color}>{STATUS[selected.status]?.label}</Tag>
              <Text type="secondary">{formatDateTime(selected.created_at)}</Text>
              <a href={publicLink(type, selected)} target="_blank" rel="noreferrer">
                Xem trên website <ExportOutlined />
              </a>
            </Space>
            <Card size="small">
              <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
                <Space>
                  <Avatar src={selected.user.avatar || undefined} icon={<UserOutlined />} />
                  <div>
                    <Text strong>{selected.user.username || '—'}</Text>
                    <div style={{ fontSize: 12, color: '#888' }}>{selected.user.email}</div>
                  </div>
                </Space>
                {selected.user.community_banned_until && new Date(selected.user.community_banned_until) > new Date() ? (
                  <Tag color="red">Khoá đến {formatDateTime(selected.user.community_banned_until)}</Tag>
                ) : (
                  <Popconfirm
                    title="Khoá đăng bài 7 ngày?"
                    description="Có thể đổi thời hạn hoặc mở khoá ở trang Thành viên."
                    okText="Khoá"
                    okButtonProps={{ danger: true }}
                    cancelText="Huỷ"
                    onConfirm={() => banAuthor(selected)}
                  >
                    <Button size="small" danger icon={<LockOutlined />}>
                      Khoá tác giả 7 ngày
                    </Button>
                  </Popconfirm>
                )}
              </Space>
            </Card>
            {selected.moderation_note && <Alert type="warning" showIcon message={selected.moderation_note} />}
            {selected.title && (
              <Title level={4} style={{ margin: 0 }}>
                {selected.title}
              </Title>
            )}
            {selected.content_html ? (
              // HTML đã được server lọc an toàn (lib/community/html.ts) trước khi lưu
              <div className="community-post-html" dangerouslySetInnerHTML={{ __html: selected.content_html }} />
            ) : (
              <Paragraph style={{ whiteSpace: 'pre-line' }}>{selected.content}</Paragraph>
            )}
            {selected.media && selected.media.length > 0 && (
              <Image.PreviewGroup>
                <Space wrap>
                  {selected.media.map((m) => (
                    <Image key={m.id} src={m.url} width={140} height={140} style={{ objectFit: 'cover', borderRadius: 6 }} />
                  ))}
                </Space>
              </Image.PreviewGroup>
            )}
            {selected.pending_reports.length > 0 && (
              <Card size="small" title={`Báo cáo đang chờ (${selected.pending_reports.length})`}>
                {selected.pending_reports.map((p, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #f5f5f5' }}>
                    <Tag color="red">{REASON[p.reason] || p.reason}</Tag>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {p.user?.username || 'ẩn danh'} · {formatDateTime(p.created_at)}
                    </Text>
                    {p.message && <div style={{ marginTop: 4 }}>{p.message}</div>}
                  </div>
                ))}
              </Card>
            )}
          </Space>
        )}
      </Drawer>

      <Modal
        title={noteTarget?.action === 'delete' ? 'Xoá nội dung' : 'Ẩn nội dung'}
        open={!!noteTarget}
        onCancel={() => setNoteTarget(null)}
        onOk={confirmNote}
        okText={noteTarget?.action === 'delete' ? 'Xoá' : 'Ẩn'}
        okButtonProps={{ danger: true, loading: !!noteTarget && acting === noteTarget.row.id }}
        cancelText="Huỷ"
      >
        <Paragraph type="secondary">
          Tác giả sẽ nhận thông báo kèm lý do.
          {type === 'comment' && ' Các phản hồi bên dưới bình luận cũng bị ẩn / xoá theo.'}
          {noteTarget?.action === 'delete' && ' Nội dung bị xoá không hiển thị lại được.'}
        </Paragraph>
        <Input.TextArea rows={3} maxLength={500} showCount value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lý do (VD: Nội dung quảng cáo, ngôn từ xúc phạm...)" />
      </Modal>
    </div>
  );
}
