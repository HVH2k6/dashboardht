import React, { useEffect, useState } from 'react';
import { Table, Button, Card, Typography, Space, Popconfirm, message, Tag, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CalendarOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';

const { Title } = Typography;

export default function EventList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [languages, setLanguages] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('vi');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [eventsRes, langRes] = (await Promise.all([
        axiosClient.get('/admin/events'),
        axiosClient.get('/languages'),
      ])) as any;

      if (eventsRes.success) {
        setData(eventsRes.data);
      }
      if (langRes.success) {
        setLanguages(langRes.data.filter((l: any) => l.is_active));
      }
    } catch (error: any) {
      message.error(error.message || 'Không thể lấy dữ liệu lễ hội');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name === 'Admin') {
      fetchData();
    }
  }, [user]);

  if (user?.role?.name !== 'Admin') {
    return <NotPermissionPage />;
  }

  const handleDelete = async (id: string) => {
    try {
      const response: any = await axiosClient.delete(`/admin/events/${id}`);
      if (response.success) {
        message.success('Xóa lễ hội thành công!');
        fetchData();
      } else {
        message.error(response.message || 'Không thể xóa lễ hội');
      }
    } catch (error: any) {
      message.error(error.message || 'Có lỗi xảy ra khi xóa.');
    }
  };

  const columns = [
    {
      title: 'Hình ảnh',
      dataIndex: 'image_url',
      key: 'image_url',
      width: 80,
      render: (url: string) =>
        url ? (
          <img
            src={url}
            alt="event"
            style={{ width: 60, height: 45, objectFit: 'cover', borderRadius: 4, border: '1px solid #f0f0f0' }}
          />
        ) : (
          '-'
        ),
    },
    {
      title: 'Tên lễ hội',
      key: 'name',
      render: (_: any, record: any) => {
        const trans = record.translations?.find((t: any) => t.language_code === activeTab);
        return <b>{trans ? trans.name : `(Chưa dịch sang ${activeTab})`}</b>;
      },
    },
    {
      title: 'Thời gian',
      key: 'time',
      render: (_: any, record: any) => {
        if (record.lunar_day && record.lunar_month) {
          return (
            <Tag color="purple">
              Âm lịch: {record.lunar_day}/{record.lunar_month}
            </Tag>
          );
        }
        if (record.solar_date) {
          return (
            <Tag color="orange">
              Dương lịch: {new Date(record.solar_date).toLocaleDateString('vi-VN')}
            </Tag>
          );
        }
        return <Tag>Chưa đặt</Tag>;
      },
    },
    {
      title: 'Địa điểm di tích',
      key: 'location',
      render: (_: any, record: any) => {
        const trans = record.translations?.find((t: any) => t.language_code === activeTab);
        return trans?.location_name || record.attraction?.translations?.[0]?.name || '-';
      },
    },
    {
      title: 'Lặp hàng năm',
      dataIndex: 'is_annual',
      key: 'is_annual',
      render: (val: boolean) => (val ? <Tag color="green">Có</Tag> : <Tag color="default">Không</Tag>),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (val: boolean) => (val ? <Tag color="success">Hiển thị</Tag> : <Tag color="error">Ẩn</Tag>),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 150,
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button
            type="primary"
            icon={<EditOutlined />}
            size="small"
            onClick={() => navigate(`/events/edit/${record.id}`)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Bạn có chắc chắn muốn xóa lễ hội này?"
            onConfirm={() => handleDelete(record.id)}
            okText="Đồng ý"
            cancelText="Hủy"
          >
            <Button type="primary" danger icon={<DeleteOutlined />} size="small">
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          <CalendarOutlined style={{ marginRight: 8, color: '#d97706' }} />
          Quản lý Lễ hội truyền thống
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/events/create')} size="large">
          Thêm lễ hội mới
        </Button>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={languages.map((lang) => ({
          key: lang.code,
          label: (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}  >
              <img src={lang.flag_icon} alt="image language" style={{ width: 24, height: 24, objectFit: 'contain' }} />
              <span>
                {lang.name}
              </span>
            </div>
          ),
        }))}
      />

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />
    </Card>
  );
}
