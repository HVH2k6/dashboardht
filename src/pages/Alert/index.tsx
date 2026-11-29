import React, { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, Space, Popconfirm, message, Tag, Modal, Form, Input, Select, Switch, DatePicker } from 'antd';
import { PlusOutlined, DeleteOutlined, AlertOutlined, EditOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';

const { Title } = Typography;
const { TextArea } = Input;

export default function AlertList() {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAlert, setEditingAlert] = useState<any | null>(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await axiosClient.get('/admin/alerts');
      if (res.success) setData(res.data);
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi tải cảnh báo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name === 'Admin') fetchData();
  }, [user]);

  if (user?.role?.name !== 'Admin') return <NotPermissionPage />;

  const handleOpenModal = (record?: any) => {
    setEditingAlert(record || null);
    if (record) {
      form.setFieldsValue({
        level: record.level,
        message: typeof record.message === 'object' ? record.message.vi : record.message,
        link: record.link,
        is_active: record.is_active,
        date_range: record.starts_at && record.ends_at ? [dayjs(record.starts_at), dayjs(record.ends_at)] : null,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ level: 'warning', is_active: true });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const payload = {
        level: values.level,
        message: { vi: values.message, en: values.message },
        link: values.link || null,
        is_active: values.is_active,
        starts_at: values.date_range?.[0]?.toISOString() || new Date().toISOString(),
        ends_at: values.date_range?.[1]?.toISOString() || null,
      };

      if (editingAlert) {
        await axiosClient.put(`/admin/alerts/${editingAlert.id}`, payload);
        message.success('Cập nhật cảnh báo thành công!');
      } else {
        await axiosClient.post('/admin/alerts', payload);
        message.success('Tạo cảnh báo thành công!');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi lưu cảnh báo');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axiosClient.delete(`/admin/alerts/${id}`);
      message.success('Đã xóa cảnh báo');
      fetchData();
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi xóa');
    }
  };

  const columns = [
    {
      title: 'Mức độ',
      dataIndex: 'level',
      key: 'level',
      width: 120,
      render: (level: string) => {
        if (level === 'danger') return <Tag color="error">Nguy hiểm</Tag>;
        if (level === 'warning') return <Tag color="warning">Cảnh báo</Tag>;
        return <Tag color="processing">Thông tin</Tag>;
      },
    },
    {
      title: 'Nội dung thông báo',
      key: 'message',
      render: (_: any, r: any) => (typeof r.message === 'object' ? r.message.vi : r.message),
    },
    {
      title: 'Liên kết đính kèm',
      dataIndex: 'link',
      key: 'link',
      render: (link: string) => (link ? <a href={link} target="_blank" rel="noreferrer">{link}</a> : '-'),
    },
    {
      title: 'Thời gian',
      key: 'time',
      render: (_: any, r: any) => (
        <span style={{ fontSize: 12 }}>
          {r.starts_at && <span>Từ: {dayjs(r.starts_at).format('DD/MM/YYYY')}</span>}
          {r.ends_at && <span style={{ display: 'block', color: '#f59e0b' }}>Đến: {dayjs(r.ends_at).format('DD/MM/YYYY')}</span>}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (val: boolean) => (val ? <Tag color="success">Đang bật</Tag> : <Tag color="default">Đã tắt</Tag>),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 120,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button icon={<EditOutlined />} size="small" onClick={() => handleOpenModal(record)} />
          <Popconfirm title="Xóa cảnh báo này?" onConfirm={() => handleDelete(record.id)} okText="Xóa" cancelText="Hủy">
            <Button type="primary" danger icon={<DeleteOutlined />} size="small" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          <AlertOutlined style={{ marginRight: 8, color: '#f59e0b' }} />
          Cảnh báo toàn trang (Phase 3)
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()} size="large">
          Tạo cảnh báo mới
        </Button>
      </div>

      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} />

      <Modal
        title={editingAlert ? 'Sửa cảnh báo' : 'Tạo cảnh báo mới'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="level" label="Mức độ nghiêm trọng" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'info', label: 'ℹ️ Thông tin thông thường (Màu xanh)' },
                { value: 'warning', label: '⚠️ Cảnh báo thời tiết / Lễ đông (Màu vàng)' },
                { value: 'danger', label: '🚨 Khẩn cấp / Bão lũ / Đóng cửa (Màu đỏ)' },
              ]}
            />
          </Form.Item>

          <Form.Item name="message" label="Nội dung thông báo hiển thị trên đầu web" rules={[{ required: true }]}>
            <TextArea rows={3} placeholder="VD: Do ảnh hưởng bão, tuyến cáp treo chùa Hương Tích tạm ngừng vận hành đến hết ngày..." />
          </Form.Item>

          <Form.Item name="link" label="Đường dẫn xem thêm (tùy chọn)">
            <Input placeholder="VD: /thong-tin-thuc-te hoặc link bài viết" />
          </Form.Item>

          <Form.Item name="date_range" label="Thời gian hiệu lực">
            <DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>

          <Form.Item name="is_active" label="Kích hoạt hiển thị ngay" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
