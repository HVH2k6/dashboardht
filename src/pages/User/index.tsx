import { useState, useEffect, useRef } from 'react';
import { Table, Button, Card, Space, message, Modal, Tag, Input, Form, Select, Switch, Segmented } from 'antd';
import { EditOutlined, LockOutlined, PlusOutlined, UnlockOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';

const { Option } = Select;

export default function UserPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [form] = Form.useForm();

  // Bộ lọc tìm kiếm; giữ trong ref để mọi lần tải lại (đổi trang, sau khi sửa) dùng đúng bộ lọc hiện tại
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const filters = useRef({ q: '', roleId: 'all', status: 'all' });

  const fetchUsers = async (page = 1, pageSize = pagination.pageSize) => {
    try {
      setLoading(true);
      const { q, roleId, status } = filters.current;
      const res: any = await axiosClient.get('/admin/users', {
        params: {
          page,
          limit: pageSize,
          q: q || undefined,
          roleId: roleId !== 'all' ? roleId : undefined,
          status: status !== 'all' ? status : undefined,
        },
      });
      if (res?.success) {
        setUsers(res.data);
        setPagination({
          current: res.pagination.current_page,
          pageSize: pageSize,
          total: res.pagination.total,
        });
      }
    } catch (error) {
      console.error(error);
      message.error('Không thể lấy danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res: any = await axiosClient.get('/admin/roles');
      if (res?.success) {
        setRoles(res.data);
      }
    } catch (error) {
      console.error('Error fetching roles', error);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const applyFilters = (next: Partial<typeof filters.current>) => {
    filters.current = { ...filters.current, ...next };
    fetchUsers(1);
  };

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
    filters.current = { q: '', roleId: 'all', status: 'all' };
    fetchUsers(1);
  };

  const hasFilter = !!search || roleFilter !== 'all' || statusFilter !== 'all';

  const handleTableChange = (newPagination: any) => {
    fetchUsers(newPagination.current, newPagination.pageSize);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    form.resetFields();
    form.setFieldsValue({ status: true });
    setModalVisible(true);
  };

  const openEditModal = (user: any) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      email: user.email,
      roleId: user.roleId,
      status: user.status
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);
      if (editingUser) {
        // Update
        const res: any = await axiosClient.put(`/admin/users/${editingUser.id}`, values);
        if (res?.success) {
          message.success('Cập nhật tài khoản thành công');
          setModalVisible(false);
          fetchUsers(pagination.current, pagination.pageSize);
        }
      } else {
        // Create
        const res: any = await axiosClient.post('/admin/users', values);
        if (res?.success) {
          message.success('Tạo tài khoản thành công');
          setModalVisible(false);
          fetchUsers();
        }
      }
    } catch (error: any) {
      message.error(error?.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user: any) => {
    try {
      setLoading(true);
      const newStatus = !user.status;
      const res: any = await axiosClient.put(`/admin/users/${user.id}`, { status: newStatus });
      if (res?.success) {
        message.success(`Đã ${newStatus ? 'mở khóa' : 'khóa'} tài khoản`);
        fetchUsers(pagination.current, pagination.pageSize);
      }
    } catch (error) {
      message.error('Không thể thay đổi trạng thái tài khoản');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Avatar',
      dataIndex: 'avatar',
      key: 'avatar',
      render: (avatar: string) => (
        <img src={avatar || 'https://api.dicebear.com/7.x/miniavs/svg?seed=1'} alt="avatar" style={{ width: 40, height: 40, borderRadius: '50%' }} />
      )
    },
    {
      title: 'Username',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Phân quyền',
      dataIndex: 'role',
      key: 'role',
      render: (role: any) => role ? <Tag color="blue">{role.name}</Tag> : <Tag>N/A</Tag>
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: boolean) => (
        status ? <Tag color="green">Hoạt động</Tag> : <Tag color="red">Bị khóa</Tag>
      )
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN')
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Button 
            type="primary" 
            ghost 
            icon={<EditOutlined />} 
            onClick={() => openEditModal(record)}
          >
            Sửa
          </Button>
          <Button 
            danger={record.status} 
            type="default"
            icon={record.status ? <LockOutlined /> : <UnlockOutlined />} 
            onClick={() => handleToggleStatus(record)}
          >
            {record.status ? 'Khóa' : 'Mở khóa'}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>Quản lý Người dùng</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
          Thêm người dùng
        </Button>
      </div>

      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Tìm theo tên, email, SĐT hoặc ID..."
            allowClear
            enterButton
            style={{ width: 340 }}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              // Bấm nút xoá (x) → bỏ lọc ngay
              if (!e.target.value && filters.current.q) applyFilters({ q: '' });
            }}
            onSearch={(v) => applyFilters({ q: v.trim() })}
          />
          <Select
            value={roleFilter}
            style={{ width: 180 }}
            onChange={(v) => {
              setRoleFilter(v);
              applyFilters({ roleId: v });
            }}
            options={[
              { value: 'all', label: 'Tất cả vai trò' },
              ...roles.map((r: { id: string; name: string }) => ({ value: r.id, label: r.name })),
              { value: 'none', label: 'Chưa có vai trò' },
            ]}
          />
          <Segmented
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v as string);
              applyFilters({ status: v as string });
            }}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'active', label: 'Đang hoạt động' },
              { value: 'locked', label: 'Đã khoá' },
            ]}
          />
          {hasFilter && (
            <Button type="link" onClick={resetFilters}>
              Xoá bộ lọc
            </Button>
          )}
        </Space>
        <Table
          dataSource={users}
          columns={columns}
          rowKey="id"
          pagination={{ ...pagination, showSizeChanger: true, showTotal: (t: number) => `${t} người dùng` }}
          loading={loading}
          onChange={handleTableChange}
        />
      </Card>

      <Modal
        title={editingUser ? 'Sửa thông tin người dùng' : 'Thêm người dùng mới'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="username"
            label="Tên người dùng (Username)"
            rules={[{ required: true, message: 'Vui lòng nhập tên người dùng' }]}
          >
            <Input placeholder="Nhập tên người dùng" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không hợp lệ' }
            ]}
          >
            <Input placeholder="Nhập email" />
          </Form.Item>

          <Form.Item
            name="password"
            label={editingUser ? "Mật khẩu mới (Để trống nếu không đổi)" : "Mật khẩu"}
            rules={[{ required: !editingUser, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password placeholder="Nhập mật khẩu" />
          </Form.Item>

          <Form.Item
            name="roleId"
            label="Phân quyền (Role)"
          >
            <Select placeholder="Chọn quyền" allowClear>
              {roles.map(r => (
                <Option key={r.id} value={r.id}>{r.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="Trạng thái hoạt động"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Bị khóa" />
          </Form.Item>

          <Form.Item style={{ textAlign: 'right', marginTop: 24, marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setModalVisible(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                {editingUser ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
