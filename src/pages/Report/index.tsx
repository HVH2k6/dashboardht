import React, { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, Space, message, Tag, Modal, Form, Input, Select } from 'antd';
import { FlagOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function ReportList() {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await axiosClient.get(`/admin/reports?status=${statusFilter}`);
      if (res.success) setData(res.data);
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi tải báo cáo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name === 'Admin') fetchData();
  }, [user, statusFilter]);

  if (user?.role?.name !== 'Admin') return <NotPermissionPage />;

  const handleOpenAction = (record: any) => {
    setSelectedReport(record);
    form.setFieldsValue({
      status: record.status || 'resolved',
      admin_note: record.admin_note || '',
    });
    setIsModalOpen(true);
  };

  const handleUpdate = async (values: any) => {
    try {
      await axiosClient.put(`/admin/reports/${selectedReport.id}`, {
        status: values.status,
        admin_note: values.admin_note,
      });
      message.success('Đã cập nhật xử lý báo cáo!');
      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi xử lý');
    }
  };

  const columns = [
    {
      title: 'Đối tượng bị báo cáo',
      key: 'target',
      render: (_: any, r: any) => (
        <div>
          <Tag color="blue">{r.target_type || 'Nội dung'}</Tag>
          <Text strong style={{ display: 'block' }}>{r.target_name || r.target_id}</Text>
        </div>
      ),
    },
    {
      title: 'Lý do báo cáo',
      dataIndex: 'reason',
      key: 'reason',
      render: (text: string) => <Tag color="volcano">{text}</Tag>,
    },
    {
      title: 'Chi tiết / Ghi chú từ khách',
      dataIndex: 'details',
      key: 'details',
      render: (text: string) => text || '-',
    },
    {
      title: 'Người báo cáo',
      key: 'reporter',
      render: (_: any, r: any) => r.user?.email || r.user_id || 'Khách vãng lai',
    },
    {
      title: 'Thời gian gửi',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (t: string) => (t ? dayjs(t).format('HH:mm DD/MM/YYYY') : '-'),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => {
        if (s === 'resolved') return <Tag color="success">Đã xử lý</Tag>;
        if (s === 'dismissed') return <Tag color="default">Đã bỏ qua</Tag>;
        return <Tag color="warning">Chờ duyệt</Tag>;
      },
    },
    {
      title: 'Xử lý',
      key: 'action',
      width: 100,
      render: (_: any, record: any) => (
        <Button size="small" type="primary" onClick={() => handleOpenAction(record)}>
          Xử lý
        </Button>
      ),
    },
  ];

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          <FlagOutlined style={{ marginRight: 8, color: '#ef4444' }} />
          Báo cáo vi phạm & Báo sai thông tin (Phase 3)
        </Title>
        <Select
          value={statusFilter}
          onChange={setStatusFilter}
          style={{ width: 160 }}
          options={[
            { value: 'pending', label: '⏳ Chờ xử lý' },
            { value: 'resolved', label: '✅ Đã xử lý' },
            { value: 'dismissed', label: '✖️ Đã bỏ qua' },
          ]}
        />
      </div>

      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} />

      <Modal
        title="Xử lý báo cáo"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="Lưu trạng thái"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" onFinish={handleUpdate}>
          <Form.Item name="status" label="Trạng thái xử lý" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'resolved', label: 'Đã xử lý (Sửa thông tin hoặc ẩn nội dung)' },
                { value: 'dismissed', label: 'Bỏ qua (Báo cáo không đúng sự thật)' },
              ]}
            />
          </Form.Item>

          <Form.Item name="admin_note" label="Ghi chú nội bộ của Admin">
            <TextArea rows={3} placeholder="Ghi nhận đã kiểm tra thực tế hoặc sửa dữ liệu..." />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
