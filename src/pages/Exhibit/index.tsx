import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Card,
  Typography,
  Space,
  Popconfirm,
  message,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Tabs,
  Row,
  Col,
  Divider,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  AppstoreOutlined,
  CompassOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../providers/AuthProvider';
import NotPermissionPage from '../NotPermissionPage';
import { generateSlug, isNonLatin } from '../../utils/slugify';
import InputImageUpload from '../../components/InputImageUpload';
import TinyMCEEditor from '../../components/TinyMCEEditor';

const { Title } = Typography;
const { TextArea } = Input;

export default function ExhibitList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attractions, setAttractions] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState('vi');
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [spaceRes, attrRes, langRes] = (await Promise.all([
        axiosClient.get('/admin/exhibits'),
        axiosClient.get('/attractions'),
        axiosClient.get('/languages'),
      ])) as any;

      if (spaceRes.success) setData(spaceRes.data);
      if (attrRes.success) setAttractions(attrRes.data);
      if (langRes.success) setLanguages(langRes.data.filter((l: any) => l.is_active));
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi tải không gian trưng bày');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name === 'Admin') fetchData();
  }, [user]);

  if (user?.role?.name !== 'Admin') return <NotPermissionPage />;

  const handleOpenModal = (record?: any) => {
    setEditingSpace(record || null);
    setActiveTab('vi');
    if (record) {
      const initialValues: any = {
        attraction_id: record.attraction_id,
        slug: record.slug,
        cover_image: record.cover_image,
        is_active: record.is_active,
      };

      record.translations?.forEach((t: any) => {
        initialValues[`name_${t.language_code}`] = t.name;
        initialValues[`slug_${t.language_code}`] = t.slug || generateSlug(t.name, t.language_code);
        initialValues[`description_${t.language_code}`] = t.description;
      });

      form.setFieldsValue(initialValues);
    } else {
      form.resetFields();
      form.setFieldsValue({ is_active: true });
    }
    setIsModalOpen(true);
  };

  // Tự động tạo slug khi người dùng gõ tên theo ngôn ngữ của tab hiện tại
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>, langCode: string) => {
    const val = e.target.value;
    const slugVal = generateSlug(val, langCode);

    form.setFieldsValue({ [`slug_${langCode}`]: slugVal });

    if (langCode === 'vi') {
      form.setFieldsValue({ slug: slugVal });
    }
  };

  const handleRegenerateLangSlug = (langCode: string) => {
    const nameVal = form.getFieldValue(`name_${langCode}`);
    if (nameVal) {
      const slugVal = generateSlug(nameVal, langCode);
      form.setFieldsValue({ [`slug_${langCode}`]: slugVal });
      if (langCode === 'vi') {
        form.setFieldsValue({ slug: slugVal });
      }
      message.success(`Đã cập nhật slug cho ngôn ngữ [${langCode}]`);
    } else {
      message.warning(`Vui lòng nhập tên (${langCode}) trước`);
    }
  };

  const handleRegenerateRootSlug = () => {
    const viName = form.getFieldValue('name_vi');
    if (viName) {
      const slugVal = generateSlug(viName, 'vi');
      form.setFieldsValue({ slug: slugVal });
      message.success('Đã đồng bộ slug chính từ tiếng Việt');
    } else {
      message.warning('Vui lòng nhập tên tiếng Việt trước');
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      const translations = languages.map((lang) => {
        const nameVal = values[`name_${lang.code}`] || values.name_vi;
        const slugVal = values[`slug_${lang.code}`] || generateSlug(nameVal, lang.code);
        return {
          language_code: lang.code,
          name: nameVal,
          slug: slugVal,
          description: values[`description_${lang.code}`] || '',
        };
      });

      const payload = {
        attraction_id: values.attraction_id,
        slug: values.slug || values.slug_vi || translations[0]?.slug,
        cover_image: values.cover_image,
        is_active: values.is_active,
        translations,
      };

      if (editingSpace) {
        await axiosClient.put(`/admin/exhibits/${editingSpace.id}`, payload);
        message.success('Cập nhật không gian trưng bày thành công!');
      } else {
        await axiosClient.post('/admin/exhibits', payload);
        message.success('Tạo không gian trưng bày thành công!');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi lưu dữ liệu');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res: any = await axiosClient.delete(`/admin/exhibits/${id}`);
      if (res.success) {
        message.success('Đã xóa không gian trưng bày');
        fetchData();
      }
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi xóa');
    }
  };

  const columns = [
    {
      title: 'Ảnh bìa',
      dataIndex: 'cover_image',
      key: 'cover_image',
      width: 80,
      render: (url: string) =>
        url ? (
          <img
            src={url}
            alt="cover"
            style={{ width: 60, height: 45, objectFit: 'cover', borderRadius: 4, border: '1px solid #f0f0f0' }}
          />
        ) : (
          '-'
        ),
    },
    {
      title: 'Tên Không gian trưng bày',
      key: 'name',
      render: (_: any, r: any) => {
        const viTrans = r.translations?.find((t: any) => t.language_code === 'vi');
        const mainName = viTrans?.name || r.translations?.[0]?.name || r.slug;
        return (
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{mainName}</div>
            <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {r.translations?.map((t: any) => (
                <Tag key={t.language_code} color="blue" style={{ fontSize: 11, padding: '0 4px', margin: 0 }}>
                  {t.language_code.toUpperCase()}
                </Tag>
              ))}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Di tích liên kết',
      key: 'attraction',
      render: (_: any, r: any) => r.attraction?.translations?.[0]?.name || r.attraction_id,
    },
    {
      title: 'Số gian',
      key: 'zones',
      render: (_: any, r: any) => <Tag color="cyan">{r.zones?.length || 0} gian</Tag>,
    },
    {
      title: 'Số hiện vật',
      key: 'items',
      render: (_: any, r: any) => <Tag color="gold">{r._count?.items || 0} hiện vật</Tag>,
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
      width: 220,
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            type="primary"
            style={{ backgroundColor: '#d97706' }}
            icon={<AppstoreOutlined />}
            size="small"
            onClick={() => navigate(`/exhibits/${record.id}/items`)}
          >
            Quản lý hiện vật
          </Button>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleOpenModal(record)}>
            Sửa
          </Button>
          <Popconfirm
            title="Xóa không gian này sẽ xóa toàn bộ hiện vật bên trong. Tiếp tục?"
            onConfirm={() => handleDelete(record.id)}
            okText="Xóa"
            cancelText="Hủy"
          >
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
          <CompassOutlined style={{ marginRight: 8, color: '#d97706' }} />
          Không gian trưng bày & Hiện vật
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()} size="large">
          Thêm không gian mới
        </Button>
      </div>

      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} />

      {/* Modal Thêm / Sửa không gian trưng bày Đa ngôn ngữ */}
      <Modal
        title={editingSpace ? 'Chỉnh sửa không gian trưng bày' : 'Thêm không gian trưng bày mới'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="Lưu không gian"
        cancelText="Hủy"
        width={760}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          {/* TABS ĐA NGÔN NGỮ */}
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={languages.map((lang) => {
              const isNonLat = isNonLatin('', lang.code);
              return {
                key: lang.code,
                label: (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {lang.flag_icon && (
                      <img src={lang.flag_icon} alt={lang.name} style={{ width: 18, height: 18, objectFit: 'contain' }} />
                    )}
                    <span>{lang.name}</span>
                  </div>
                ),
                children: (
                  <div style={{ marginTop: 8 }}>
                    <Form.Item
                      name={`name_${lang.code}`}
                      label={`Tên nhà trưng bày / bảo tàng (${lang.name})`}
                      rules={lang.code === 'vi' ? [{ required: true, message: 'Vui lòng nhập tên tiếng Việt' }] : []}
                    >
                      <Input
                        placeholder={
                          lang.code === 'vi'
                            ? 'VD: Nhà trưng bày hiện vật Khu lưu niệm Nguyễn Du...'
                            : `Tên không gian (${lang.name})...`
                        }
                        onChange={(e) => handleNameChange(e, lang.code)}
                      />
                    </Form.Item>

                    <Form.Item
                      name={`slug_${lang.code}`}
                      label={
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                          <span>Đường dẫn tĩnh (Slug - {lang.name})</span>
                          <Button
                            type="link"
                            size="small"
                            icon={<SyncOutlined />}
                            onClick={() => handleRegenerateLangSlug(lang.code)}
                            style={{ padding: 0, height: 'auto', fontSize: 12 }}
                          >
                            Tạo từ tên
                          </Button>
                        </div>
                      }
                      tooltip={
                        isNonLat
                          ? 'Ngôn ngữ phi Latin: tự động mã hóa dạng URL-encode (%XX%XX...) giống Namu.wiki'
                          : 'Tự động tạo slug chuẩn SEO'
                      }
                    >
                      <Input placeholder={isNonLat ? 'Tự động tạo %EB%A6%AC%EA%B7%B8... từ tên' : 'tu-dong-tao-slug'} />
                    </Form.Item>

                    <Form.Item name={`description_${lang.code}`} label={`Mô tả không gian (${lang.name})`}>
                      <TinyMCEEditor placeholder={`Giới thiệu khái quát về phòng trưng bày (${lang.name})...`} height={300} />
                    </Form.Item>
                  </div>
                ),
              };
            })}
          />

          <Divider style={{ margin: '12px 0' }} />

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item
                name="slug"
                label={
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                    <span>Đường dẫn chính (Default Slug)</span>
                    <Button
                      type="link"
                      size="small"
                      icon={<SyncOutlined />}
                      onClick={handleRegenerateRootSlug}
                      style={{ padding: 0, height: 'auto', fontSize: 12 }}
                    >
                      Đồng bộ tiếng Việt
                    </Button>
                  </div>
                }
                rules={[{ required: true, message: 'Bắt buộc nhập slug' }]}
              >
                <Input placeholder="nha-trung-bay-nguyen-du" />
              </Form.Item>
            </Col>

            <Col span={10}>
              <Form.Item
                name="attraction_id"
                label="Gắn với Khu di tích"
                rules={[{ required: true, message: 'Vui lòng chọn điểm du lịch' }]}
              >
                <Select
                  showSearch
                  placeholder="Chọn khu di tích"
                  optionFilterProp="children"
                  options={attractions.map((a) => ({
                    value: a.id,
                    label: a.translations?.[0]?.name || a.id,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="cover_image" label="Ảnh bìa không gian (Góc rộng)">
            <InputImageUpload />
          </Form.Item>

          <Form.Item name="is_active" label="Trạng thái hiển thị web" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
