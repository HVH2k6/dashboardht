import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, GiftOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, TrophyOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import InputImageUpload from '../../components/InputImageUpload';
import { errorMessage, formatDate, formatDateTime } from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

type Localized = Record<string, string> | null;

interface BadgeRow {
  id: string;
  code: string;
  name: Localized;
  description: Localized;
  icon?: string | null;
  rule_type: string;
  threshold: number;
  points_reward: number;
  position: number;
  is_active: boolean;
  awarded_count: number;
}

interface VoucherRow {
  id: string;
  title: Localized;
  description: Localized;
  discount_text?: string | null;
  image?: string | null;
  points_cost: number;
  quantity?: number | null;
  redeemed_count: number;
  used_count: number;
  per_user_limit: number;
  valid_from?: string | null;
  valid_until?: string | null;
  shop_id?: string | null;
  shop?: { id: string; name: string } | null;
  is_active: boolean;
}

const RULES: Record<string, string> = {
  checkin_count: 'Số lần check-in',
  distinct_attractions: 'Số địa điểm khác nhau đã check-in',
  post_count: 'Số bài viết',
  answer_count: 'Số câu trả lời',
  follower_count: 'Số người theo dõi',
};

const vi = (v: Localized) => v?.vi || Object.values(v || {})[0] || '';

/** Ô nhập vi / en cho trường đa ngôn ngữ (lưu dạng { vi, en }). */
function LocalizedInputs({ name, label, required, textarea }: { name: string; label: string; required?: boolean; textarea?: boolean }) {
  const Field = textarea ? Input.TextArea : Input;
  return (
    <Row gutter={12}>
      <Col span={12}>
        <Form.Item name={[name, 'vi']} label={`${label} (Tiếng Việt)`} rules={required ? [{ required: true, message: 'Bắt buộc' }] : []}>
          <Field maxLength={500} {...(textarea ? { rows: 2 } : {})} />
        </Form.Item>
      </Col>
      <Col span={12}>
        <Form.Item name={[name, 'en']} label={`${label} (English)`}>
          <Field maxLength={500} {...(textarea ? { rows: 2 } : {})} />
        </Form.Item>
      </Col>
    </Row>
  );
}

/* ------------------------------------------------------------------ Huy hiệu */

function BadgesTab() {
  const [rows, setRows] = useState<BadgeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BadgeRow | 'new' | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await axiosClient.get('/admin/community/badges');
      if (res.success) setRows(res.data);
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải huy hiệu'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const open = (row: BadgeRow | 'new') => {
    form.resetFields();
    form.setFieldsValue(
      row === 'new'
        ? { rule_type: 'checkin_count', threshold: 1, points_reward: 10, position: rows.length + 1, is_active: true, icon: '🏅' }
        : { ...row, name: row.name || {}, description: row.description || {} },
    );
    setEditing(row);
  };

  const save = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const res: any =
        editing === 'new'
          ? await axiosClient.post('/admin/community/badges', values)
          : await axiosClient.patch(`/admin/community/badges/${(editing as BadgeRow).id}`, values);
      if (res.success) {
        message.success('Đã lưu huy hiệu');
        setEditing(null);
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể lưu'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: BadgeRow) => {
    try {
      const res: any = await axiosClient.delete(`/admin/community/badges/${row.id}`);
      if (res.success) {
        message.success(res.deactivated ? 'Huy hiệu đã có người nhận nên chỉ được tắt' : 'Đã xoá huy hiệu');
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể xoá'));
    }
  };

  const toggle = async (row: BadgeRow, is_active: boolean) => {
    try {
      await axiosClient.patch(`/admin/community/badges/${row.id}`, { is_active });
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, is_active } : r)));
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    }
  };

  const columns: ColumnsType<BadgeRow> = [
    {
      title: 'Huy hiệu',
      key: 'name',
      render: (_, r) => (
        <Space>
          <span style={{ fontSize: 28 }}>{r.icon || '🏅'}</span>
          <div>
            <Text strong>{vi(r.name)}</Text>
            <div style={{ fontSize: 12, color: '#888' }}>{vi(r.description)}</div>
            <Text code style={{ fontSize: 11 }}>
              {r.code}
            </Text>
          </div>
        </Space>
      ),
    },
    { title: 'Điều kiện', key: 'rule', width: 240, render: (_, r) => `${RULES[r.rule_type] || r.rule_type} ≥ ${r.threshold}` },
    { title: 'Thưởng', dataIndex: 'points_reward', width: 90, render: (v: number) => (v ? `+${v} điểm` : '—') },
    { title: 'Đã trao', dataIndex: 'awarded_count', width: 90 },
    { title: 'Bật', key: 'active', width: 70, render: (_, r) => <Switch size="small" checked={r.is_active} onChange={(v) => toggle(r, v)} /> },
    {
      title: '',
      key: 'action',
      width: 100,
      render: (_, r) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} onClick={() => open(r)} />
          <Popconfirm
            title="Xoá huy hiệu?"
            description={r.awarded_count ? 'Đã có người nhận nên huy hiệu sẽ chỉ bị tắt.' : undefined}
            okText="Xoá"
            okButtonProps={{ danger: true }}
            cancelText="Huỷ"
            onConfirm={() => remove(r)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space style={{ marginBottom: 12, justifyContent: 'space-between', width: '100%' }} wrap>
        <Text type="secondary">Người dùng nhận huy hiệu khi đạt ngưỡng ở lần hoạt động tiếp theo cùng loại (check-in, đăng bài, trả lời...).</Text>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
            Thêm huy hiệu
          </Button>
        </Space>
      </Space>
      <Table rowKey="id" columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{ x: 800 }} />

      <Modal
        title={editing === 'new' ? 'Thêm huy hiệu' : 'Sửa huy hiệu'}
        open={!!editing}
        onCancel={() => setEditing(null)}
        onOk={save}
        okText="Lưu"
        cancelText="Huỷ"
        okButtonProps={{ loading: saving }}
        width={680}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                name="code"
                label="Mã"
                rules={[{ required: true, pattern: /^[a-z0-9_]{2,40}$/, message: 'a-z, 0-9, _ (2–40 ký tự)' }]}
                tooltip="Mã định danh, không đổi sau khi tạo"
              >
                <Input placeholder="explorer_10" disabled={editing !== 'new'} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="icon" label="Biểu tượng">
                <Input maxLength={8} placeholder="🏅" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="rule_type" label="Điều kiện" rules={[{ required: true }]}>
                <Select options={Object.entries(RULES).map(([value, label]) => ({ value, label }))} />
              </Form.Item>
            </Col>
          </Row>
          <LocalizedInputs name="name" label="Tên" required />
          <LocalizedInputs name="description" label="Mô tả" textarea />
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="threshold" label="Ngưỡng" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="points_reward" label="Điểm thưởng">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="position" label="Thứ tự">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={3}>
              <Form.Item name="is_active" label="Bật" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ Voucher */

function VouchersTab() {
  const [rows, setRows] = useState<VoucherRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState<{ value: string; label: string }[]>([]);
  const [editing, setEditing] = useState<VoucherRow | 'new' | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await axiosClient.get('/admin/community/vouchers', { params: { page, limit: 20 } });
      if (res.success) {
        setRows(res.data);
        setTotal(res.total);
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải voucher'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    axiosClient
      .get('/admin/shops', { params: { page: 1, limit: 200 } })
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setShops(
          list.map((s: any) => ({
            value: s.id,
            label: s.translations?.find((tr: any) => tr.language_code === 'vi')?.name || s.translations?.[0]?.name || s.user?.username || s.id,
          })),
        );
      })
      .catch(() => setShops([]));
  }, []);

  const open = (row: VoucherRow | 'new') => {
    form.resetFields();
    form.setFieldsValue(
      row === 'new'
        ? { points_cost: 100, per_user_limit: 1, is_active: true, title: {}, description: {} }
        : {
            ...row,
            title: row.title || {},
            description: row.description || {},
            valid_range: [row.valid_from ? dayjs(row.valid_from) : null, row.valid_until ? dayjs(row.valid_until) : null],
          },
    );
    setEditing(row);
  };

  const save = async () => {
    const values = await form.validateFields();
    const [from, until] = (values.valid_range || []) as [Dayjs | null, Dayjs | null];
    const payload = {
      ...values,
      valid_range: undefined,
      valid_from: from ? from.startOf('day').toISOString() : null,
      valid_until: until ? until.endOf('day').toISOString() : null,
      quantity: values.quantity ?? null,
      shop_id: values.shop_id || null,
    };
    setSaving(true);
    try {
      const res: any =
        editing === 'new'
          ? await axiosClient.post('/admin/community/vouchers', payload)
          : await axiosClient.patch(`/admin/community/vouchers/${(editing as VoucherRow).id}`, payload);
      if (res.success) {
        message.success('Đã lưu voucher');
        setEditing(null);
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể lưu'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: VoucherRow) => {
    try {
      const res: any = await axiosClient.delete(`/admin/community/vouchers/${row.id}`);
      if (res.success) {
        message.success(res.deactivated ? 'Voucher đã có người đổi nên chỉ được tắt' : 'Đã xoá voucher');
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể xoá'));
    }
  };

  const expired = (r: VoucherRow) => !!r.valid_until && new Date(r.valid_until) < new Date();

  const columns: ColumnsType<VoucherRow> = [
    {
      title: 'Voucher',
      key: 'title',
      render: (_, r) => (
        <Space>
          {r.image ? (
            <Image src={r.image} width={52} height={52} style={{ objectFit: 'cover', borderRadius: 6 }} />
          ) : (
            <GiftOutlined style={{ fontSize: 28, color: '#fa8c16', width: 52 }} />
          )}
          <div>
            <Text strong>{vi(r.title)}</Text>
            {r.discount_text && <div style={{ fontSize: 12, color: '#d46b08' }}>{r.discount_text}</div>}
            <div style={{ fontSize: 12, color: '#888' }}>{r.shop?.name || 'Không gắn cửa hàng'}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Giá đổi', dataIndex: 'points_cost', width: 100, render: (v: number) => <Text strong>{v} điểm</Text> },
    {
      title: 'Đã đổi / dùng',
      key: 'usage',
      width: 140,
      render: (_, r) => (
        <span>
          {r.redeemed_count}
          {r.quantity != null ? ` / ${r.quantity}` : ''} · dùng {r.used_count}
        </span>
      ),
    },
    {
      title: 'Hiệu lực',
      key: 'valid',
      width: 200,
      render: (_, r) =>
        r.valid_from || r.valid_until ? (
          <span style={{ fontSize: 12 }}>
            {formatDate(r.valid_from) === '—' ? '…' : formatDate(r.valid_from)} → {formatDate(r.valid_until) === '—' ? '…' : formatDate(r.valid_until)}
            {expired(r) && (
              <Tag color="default" style={{ marginLeft: 6 }}>
                Hết hạn
              </Tag>
            )}
          </span>
        ) : (
          <Text type="secondary">Không thời hạn</Text>
        ),
    },
    { title: 'Bật', dataIndex: 'is_active', width: 70, render: (v: boolean) => (v ? <Tag color="green">Bật</Tag> : <Tag>Tắt</Tag>) },
    {
      title: '',
      key: 'action',
      width: 100,
      render: (_, r) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} onClick={() => open(r)} />
          <Popconfirm
            title="Xoá voucher?"
            description={r.redeemed_count ? 'Đã có người đổi nên voucher sẽ chỉ bị tắt.' : undefined}
            okText="Xoá"
            okButtonProps={{ danger: true }}
            cancelText="Huỷ"
            onConfirm={() => remove(r)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Space style={{ marginBottom: 12, justifyContent: 'space-between', width: '100%' }} wrap>
        <Text type="secondary">Người dùng đổi điểm lấy mã voucher, đưa mã cho cửa hàng khi sử dụng. Chủ cửa hàng hoặc admin xác nhận mã ở tab "Tra cứu mã".</Text>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
            Thêm voucher
          </Button>
        </Space>
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={rows}
        loading={loading}
        scroll={{ x: 900 }}
        pagination={{ current: page, pageSize: 20, total, onChange: setPage }}
      />

      <Modal
        title={editing === 'new' ? 'Thêm voucher' : 'Sửa voucher'}
        open={!!editing}
        onCancel={() => setEditing(null)}
        onOk={save}
        okText="Lưu"
        cancelText="Huỷ"
        okButtonProps={{ loading: saving }}
        width={760}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <LocalizedInputs name="title" label="Tên voucher" required />
          <LocalizedInputs name="description" label="Mô tả / điều kiện" textarea />
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="discount_text" label="Ưu đãi (hiển thị nổi bật)">
                <Input maxLength={120} placeholder="VD: Giảm 10% / Tặng 1 hộp kẹo cu đơ" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="shop_id" label="Cửa hàng áp dụng">
                <Select allowClear showSearch optionFilterProp="label" options={shops} placeholder="Không gắn cửa hàng" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={6}>
              <Form.Item name="points_cost" label="Giá đổi (điểm)" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="quantity" label="Số lượng" tooltip="Để trống = không giới hạn">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="per_user_limit" label="Mỗi người tối đa">
                <InputNumber min={1} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="is_active" label="Bật" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="valid_range" label="Thời gian hiệu lực">
            <DatePicker.RangePicker allowEmpty={[true, true]} format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="image" label="Ảnh">
            <InputImageUpload />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ Tra cứu mã */

interface RedemptionInfo {
  code: string;
  status: string;
  used_at?: string | null;
  created_at: string;
  customer?: string | null;
  voucher: { title: string; discount_text?: string | null; valid_until?: string | null };
}

const REDEMPTION_STATUS: Record<string, { label: string; color: string }> = {
  active: { label: 'Còn hiệu lực', color: 'green' },
  used: { label: 'Đã sử dụng', color: 'default' },
  expired: { label: 'Hết hạn', color: 'red' },
};

function RedemptionTab() {
  const [code, setCode] = useState('');
  const [info, setInfo] = useState<RedemptionInfo | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const lookup = async (value: string) => {
    const c = value.trim().toUpperCase();
    if (!c) return;
    setLoading(true);
    setError('');
    setInfo(null);
    try {
      const res: any = await axiosClient.get(`/community/redemptions/${encodeURIComponent(c)}`);
      if (res.success) setInfo(res.data);
    } catch (e) {
      setError(errorMessage(e, 'Không tìm thấy mã'));
    } finally {
      setLoading(false);
    }
  };

  const confirmUse = async () => {
    if (!info) return;
    setConfirming(true);
    try {
      const res: any = await axiosClient.post(`/community/redemptions/${encodeURIComponent(info.code)}`);
      if (res.success) {
        message.success('Đã xác nhận sử dụng voucher');
        lookup(info.code);
      }
    } catch (e) {
      message.error(errorMessage(e, 'Không thể xác nhận'));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <Paragraph type="secondary">Nhập mã khách đưa (dạng HT-XXXX-XXXX) để kiểm tra và xác nhận đã sử dụng. Mỗi mã chỉ dùng được một lần.</Paragraph>
      <Input.Search
        size="large"
        placeholder="HT-XXXX-XXXX"
        enterButton={<><SearchOutlined /> Tra cứu</>}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        onSearch={lookup}
        loading={loading}
        style={{ fontFamily: 'monospace' }}
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginTop: 16 }} />}
      {info && (
        <Card style={{ marginTop: 16 }}>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Mã">
              <Text code strong style={{ fontSize: 16 }}>
                {info.code}
              </Text>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={REDEMPTION_STATUS[info.status]?.color}>{REDEMPTION_STATUS[info.status]?.label || info.status}</Tag>
              {info.used_at && <Text type="secondary"> lúc {formatDateTime(info.used_at)}</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="Voucher">
              {info.voucher.title}
              {info.voucher.discount_text && <div style={{ color: '#d46b08' }}>{info.voucher.discount_text}</div>}
            </Descriptions.Item>
            <Descriptions.Item label="Khách">{info.customer || '—'}</Descriptions.Item>
            <Descriptions.Item label="Ngày đổi">{formatDateTime(info.created_at)}</Descriptions.Item>
            <Descriptions.Item label="Hạn dùng">{info.voucher.valid_until ? formatDate(info.voucher.valid_until) : 'Không thời hạn'}</Descriptions.Item>
          </Descriptions>
          {info.status === 'active' && (
            <Popconfirm title="Xác nhận khách đã sử dụng voucher này?" okText="Xác nhận" cancelText="Huỷ" onConfirm={confirmUse}>
              <Button type="primary" block size="large" style={{ marginTop: 16 }} loading={confirming}>
                Xác nhận đã sử dụng
              </Button>
            </Popconfirm>
          )}
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Trang */

export default function CommunityRewardsPage() {
  const { user } = useAuth();
  if (user?.role?.name !== 'Admin') return <NotPermissionPage />;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Huy hiệu & voucher
        </Title>
        <Text type="secondary">Điểm thưởng từ check-in và hoạt động cộng đồng; người dùng đổi điểm lấy voucher của cửa hàng địa phương.</Text>
      </div>
      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          items={[
            { key: 'badges', label: <span><TrophyOutlined /> Huy hiệu</span>, children: <BadgesTab /> },
            { key: 'vouchers', label: <span><GiftOutlined /> Voucher</span>, children: <VouchersTab /> },
            { key: 'redemption', label: <span><SearchOutlined /> Tra cứu mã</span>, children: <RedemptionTab /> },
          ]}
        />
      </Card>
    </div>
  );
}
