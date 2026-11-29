import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Input, Popconfirm, QRCode, Row, Select, Space, Switch, Table, Tabs, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CopyOutlined, DeleteOutlined, DownloadOutlined, PlusOutlined, PrinterOutlined, QrcodeOutlined, StopOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { errorMessage, formatDateTime } from '../../utils/phase7';

const { Title, Text, Paragraph } = Typography;

/* ------------------------------------------------------------------ Từ khoá cấm */

interface Keyword {
  id: string;
  keyword: string;
  is_active: boolean;
  created_at: string;
}

function KeywordsTab() {
  const [rows, setRows] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await axiosClient.get('/admin/community/keywords');
      if (res.success) setRows(res.data);
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tải từ khoá'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Nhiều từ khoá: mỗi dòng hoặc ngăn bằng dấu phẩy
  const parsed = useMemo(
    () => [...new Set(input.split(/[\n,]/).map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 2 && k.length <= 60))],
    [input],
  );

  const add = async () => {
    if (!parsed.length) return;
    setAdding(true);
    try {
      const res: any = await axiosClient.post('/admin/community/keywords', { keywords: parsed });
      if (res.success) {
        message.success(res.created ? `Đã thêm ${res.created} từ khoá` : 'Các từ khoá đã có sẵn');
        setInput('');
        fetchData();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể thêm'));
    } finally {
      setAdding(false);
    }
  };

  const toggle = async (row: Keyword, is_active: boolean) => {
    try {
      await axiosClient.patch(`/admin/community/keywords/${row.id}`, { is_active });
      setRows((list) => list.map((r) => (r.id === row.id ? { ...r, is_active } : r)));
    } catch (error) {
      message.error(errorMessage(error, 'Không thể cập nhật'));
    }
  };

  const remove = async (row: Keyword) => {
    try {
      await axiosClient.delete(`/admin/community/keywords/${row.id}`);
      setRows((list) => list.filter((r) => r.id !== row.id));
    } catch (error) {
      message.error(errorMessage(error, 'Không thể xoá'));
    }
  };

  const shown = rows.filter((r) => !filter || r.keyword.includes(filter.toLowerCase()));
  const columns: ColumnsType<Keyword> = [
    { title: 'Từ khoá', dataIndex: 'keyword', render: (v: string) => <Text code>{v}</Text> },
    { title: 'Thêm lúc', dataIndex: 'created_at', width: 160, render: (v: string) => formatDateTime(v) },
    { title: 'Bật', key: 'active', width: 80, render: (_, r) => <Switch size="small" checked={r.is_active} onChange={(v) => toggle(r, v)} /> },
    {
      title: '',
      key: 'action',
      width: 60,
      render: (_, r) => (
        <Popconfirm title="Xoá từ khoá?" okText="Xoá" okButtonProps={{ danger: true }} cancelText="Huỷ" onConfirm={() => remove(r)}>
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <Row gutter={24}>
      <Col xs={24} lg={9}>
        <Card size="small" title="Thêm từ khoá">
          <Paragraph type="secondary" style={{ fontSize: 13 }}>
            Bài viết, bình luận, câu hỏi, câu trả lời chứa từ khoá sẽ chuyển sang <b>Chờ duyệt</b> thay vì hiển thị ngay. So khớp theo từ, không phân biệt hoa
            thường và dấu (ví dụ "lua dao" khớp cả "lừa đảo").
          </Paragraph>
          <Input.TextArea rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder={'Mỗi dòng một từ / cụm từ, hoặc ngăn bằng dấu phẩy\nVD:\nlừa đảo\nvay tiền nhanh'} />
          <Button type="primary" block icon={<PlusOutlined />} style={{ marginTop: 12 }} disabled={!parsed.length} loading={adding} onClick={add}>
            Thêm {parsed.length || ''} từ khoá
          </Button>
        </Card>
      </Col>
      <Col xs={24} lg={15}>
        <Space style={{ marginBottom: 12 }}>
          <Input.Search placeholder="Lọc từ khoá..." allowClear value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: 240 }} />
          <Text type="secondary">
            {rows.filter((r) => r.is_active).length} đang bật / {rows.length}
          </Text>
        </Space>
        <Table
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={shown}
          loading={loading}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có từ khoá" /> }}
        />
      </Col>
    </Row>
  );
}

/* ------------------------------------------------------------------ Mã QR check-in */

interface QrData {
  attraction: { id: string; name: string; has_coordinates: boolean };
  token: string;
  url: string;
}

function CheckinQrTab() {
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [attractionId, setAttractionId] = useState<string>();
  const [qr, setQr] = useState<QrData | null>(null);
  const [loading, setLoading] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    axiosClient
      .get('/attractions')
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setOptions(
          list
            .map((a: any) => ({
              value: a.id,
              label: a.translations?.find((tr: any) => tr.language_code === 'vi')?.name || a.translations?.[0]?.name || a.id,
            }))
            .sort((a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, 'vi')),
        );
      })
      .catch(() => message.error('Không thể tải danh sách địa điểm'))
      .finally(() => setLoadingOptions(false));
  }, []);

  const generate = async (id: string) => {
    setAttractionId(id);
    setLoading(true);
    setQr(null);
    try {
      const res: any = await axiosClient.get('/admin/community/check-in-qr', { params: { attraction_id: id } });
      if (res.success) setQr(res.data);
    } catch (error) {
      message.error(errorMessage(error, 'Không thể tạo mã QR'));
    } finally {
      setLoading(false);
    }
  };

  const fileName = (qr?.attraction.name || 'checkin')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase();

  const download = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `qr-checkin-${fileName}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  // Bản in A5: tên địa điểm + mã QR lớn + hướng dẫn
  const print = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas || !qr) return;
    const w = window.open('', '_blank', 'width=600,height=800');
    if (!w) return;
    const name = qr.attraction.name.replace(/[<>&]/g, '');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>QR check-in</title>
      <style>@page{size:A5;margin:16mm}body{font-family:system-ui,sans-serif;text-align:center;color:#1c1917}
      h1{font-size:24px;margin:0 0 6px}p{margin:6px 0;color:#57534e}img{width:70%;margin:18px auto}.brand{color:#ea580c;font-weight:700}</style></head>
      <body><p class="brand">Hà Tĩnh Travel</p><h1>${name}</h1><p>Quét mã để check-in và nhận điểm thưởng</p>
      <img src="${canvas.toDataURL('image/png')}" alt=""><p>Scan to check in and earn reward points</p></body></html>`);
    w.document.close();
    w.onload = () => w.print();
  };

  return (
    <Row gutter={24}>
      <Col xs={24} lg={10}>
        <Paragraph type="secondary">
          Mã QR in đặt tại điểm đến. Du khách quét → mở trang check-in trên website → nhận điểm thưởng (mỗi địa điểm 1 lần / ngày). Mỗi địa điểm có một mã cố
          định; đổi <Text code>CHECKIN_QR_SECRET</Text> sẽ vô hiệu hoá toàn bộ mã đã in.
        </Paragraph>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Chọn địa điểm..."
          style={{ width: '100%' }}
          size="large"
          loading={loadingOptions}
          options={options}
          value={attractionId}
          onChange={generate}
        />
      </Col>
      <Col xs={24} lg={14}>
        {loading || qr ? (
          <Card loading={loading} style={{ textAlign: 'center' }}>
            {qr && (
              <Space direction="vertical" size={12} style={{ width: '100%', alignItems: 'center' }}>
                <Title level={4} style={{ margin: 0 }}>
                  {qr.attraction.name}
                </Title>
                {!qr.attraction.has_coordinates && (
                  <Alert type="info" showIcon message="Địa điểm chưa có toạ độ nên chỉ check-in được bằng mã QR này (không dùng được GPS)." />
                )}
                <div ref={qrRef} style={{ display: 'inline-block', padding: 12, background: '#fff', borderRadius: 12 }}>
                  <QRCode value={qr.url} size={280} errorLevel="M" bgColor="#ffffff" />
                </div>
                <Input
                  readOnly
                  value={qr.url}
                  addonAfter={
                    <CopyOutlined
                      onClick={() => {
                        navigator.clipboard?.writeText(qr.url);
                        message.success('Đã sao chép link');
                      }}
                    />
                  }
                />
                {!/^https?:\/\//.test(qr.url) && (
                  <Alert type="warning" showIcon icon={<StopOutlined />} message="Link chưa có tên miền: đặt NEXT_PUBLIC_SITE_URL trong .env của website trước khi in." />
                )}
                <Space>
                  <Button icon={<DownloadOutlined />} onClick={download}>
                    Tải PNG
                  </Button>
                  <Button type="primary" icon={<PrinterOutlined />} onClick={print}>
                    In mã (A5)
                  </Button>
                </Space>
              </Space>
            )}
          </Card>
        ) : (
          <Card style={{ textAlign: 'center' }}>
            <Empty image={<QrcodeOutlined style={{ fontSize: 64, color: '#d9d9d9' }} />} description="Chọn địa điểm để tạo mã QR check-in" />
          </Card>
        )}
      </Col>
    </Row>
  );
}

/* ------------------------------------------------------------------ Trang */

export default function CommunitySettingsPage() {
  const { user } = useAuth();
  if (user?.role?.name !== 'Admin') return <NotPermissionPage />;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Thiết lập cộng đồng
        </Title>
        <Text type="secondary">Lọc từ khoá tự động và mã QR check-in tại điểm đến.</Text>
      </div>
      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Tabs
          items={[
            { key: 'keywords', label: <span><StopOutlined /> Từ khoá cấm</span>, children: <KeywordsTab /> },
            { key: 'qr', label: <span><QrcodeOutlined /> Mã QR check-in</span>, children: <CheckinQrTab /> },
          ]}
        />
      </Card>
    </div>
  );
}
