import React, { useEffect, useState } from 'react';
import {
  Form,
  Input,
  Button,
  Card,
  Typography,
  Switch,
  Row,
  Col,
  Select,
  DatePicker,
  message,
  Tabs,
  InputNumber,
  Space,
} from 'antd';
import { ArrowLeftOutlined, SaveOutlined, SyncOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import axiosClient from '../../api/axiosClient';
import { generateSlug, isNonLatin } from '../../utils/slugify';
import InputImageUpload from '../../components/InputImageUpload';
import TinyMCEEditor from '../../components/TinyMCEEditor';

const { Title } = Typography;
const { TextArea } = Input;

export default function EventEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [languages, setLanguages] = useState<any[]>([]);
  const [attractions, setAttractions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('vi');

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const [langRes, attrRes, eventRes] = (await Promise.all([
          axiosClient.get('/languages'),
          axiosClient.get('/attractions'),
          axiosClient.get(`/admin/events/${id}`),
        ])) as any;

        if (langRes.success) {
          setLanguages(langRes.data.filter((l: any) => l.is_active));
        }
        if (attrRes.success) {
          setAttractions(attrRes.data);
        }
        if (eventRes.success) {
          const ev = eventRes.data;
          const initialValues: any = {
            slug: ev.slug,
            image_url: ev.image_url,
            attraction_id: ev.attraction_id,
            solar_date: ev.solar_date ? dayjs(ev.solar_date) : null,
            lunar_day: ev.lunar_day,
            lunar_month: ev.lunar_month,
            is_annual: ev.is_annual,
            is_active: ev.is_active,
          };

          ev.translations?.forEach((t: any) => {
            initialValues[`name_${t.language_code}`] = t.name;
            initialValues[`slug_${t.language_code}`] = t.slug || (t.name ? generateSlug(t.name, t.language_code) : '');
            initialValues[`description_${t.language_code}`] = t.description;
            initialValues[`location_name_${t.language_code}`] = t.location_name;
            initialValues[`content_${t.language_code}`] = t.content;
          });

          form.setFieldsValue(initialValues);
        }
      } catch (error) {
        message.error('Lỗi khi tải thông tin lễ hội');
      }
    };
    fetchInit();
  }, [id, form]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>, langCode: string) => {
    const val = e.target.value;
    const slugVal = generateSlug(val, langCode);

    // Điền slug riêng của ngôn ngữ này
    form.setFieldsValue({ [`slug_${langCode}`]: slugVal });

    // Nếu đang ở tiếng Việt, đồng thời cập nhật cả slug chính của Event nếu slug chính chưa bị đổi riêng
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
      message.success(`Đã cập nhật slug cho ngôn ngữ [${langCode}]!`);
    } else {
      message.warning(`Vui lòng nhập tên lễ hội (${langCode}) trước`);
    }
  };

  const handleRegenerateRootSlug = () => {
    const viName = form.getFieldValue('name_vi');
    if (viName) {
      const slugVal = generateSlug(viName, 'vi');
      form.setFieldsValue({ slug: slugVal });
      message.success('Đã cập nhật slug chính từ tên tiếng Việt!');
    } else {
      message.warning('Vui lòng nhập tên lễ hội tiếng Việt trước khi tạo slug');
    }
  };

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const translations = languages.map((lang) => {
        const nameVal = values[`name_${lang.code}`] || values.name_vi;
        const slugVal = values[`slug_${lang.code}`] || generateSlug(nameVal, lang.code);
        return {
          language_code: lang.code,
          name: nameVal,
          slug: slugVal,
          description: values[`description_${lang.code}`] || '',
          location_name: values[`location_name_${lang.code}`] || '',
          content: values[`content_${lang.code}`] || '',
        };
      });

      const payload = {
        slug: values.slug || values.slug_vi || translations[0]?.slug,
        image_url: values.image_url,
        attraction_id: values.attraction_id || null,
        solar_date: values.solar_date ? values.solar_date.format('YYYY-MM-DD') : null,
        lunar_day: values.lunar_day || null,
        lunar_month: values.lunar_month || null,
        is_annual: values.is_annual !== undefined ? values.is_annual : true,
        is_active: values.is_active !== undefined ? values.is_active : true,
        translations,
      };

      const res: any = await axiosClient.put(`/admin/events/${id}`, payload);
      if (res.success) {
        message.success('Cập nhật lễ hội thành công!');
        navigate('/events');
      } else {
        message.error(res.message || 'Cập nhật thất bại');
      }
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi cập nhật lễ hội');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/events')} style={{ marginRight: 16 }}>
          Quay lại
        </Button>
        <Title level={3} style={{ margin: 0 }}>
          Chỉnh sửa Lễ hội truyền thống
        </Title>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Row gutter={24}>
          <Col xs={24} md={15}>
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={languages.map((lang) => {
                const isNonLat = isNonLatin('', lang.code);
                return {
                  key: lang.code,
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {lang.flag_icon ? (
                        <img
                          src={lang.flag_icon}
                          alt={lang.name}
                          style={{ width: 20, height: 20, objectFit: 'contain' }}
                        />
                      ) : null}
                      <span>{lang.name}</span>
                    </div>
                  ),
                  children: (
                    <div style={{ marginTop: 12 }}>
                      <Form.Item
                        name={`name_${lang.code}`}
                        label={`Tên lễ hội (${lang.name})`}
                        rules={lang.code === 'vi' ? [{ required: true, message: 'Vui lòng nhập tên tiếng Việt' }] : []}
                      >
                        <Input
                          placeholder="Tên lễ hội..."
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
                        tooltip={isNonLat ? 'Ngôn ngữ phi Latin: tự động mã hóa dạng URL-encode (%XX%XX...) giống Namu.wiki' : 'Tự động tạo slug chuẩn SEO'}
                      >
                        <Input
                          placeholder={isNonLat ? 'Tự động tạo %EB%A6%AC%EA%B7%B8... từ tên' : 'tu-dong-tao-slug'}
                        />
                      </Form.Item>

                      <Form.Item name={`location_name_${lang.code}`} label={`Địa điểm tổ chức (${lang.name})`}>
                        <Input placeholder="Địa điểm tổ chức..." />
                      </Form.Item>

                      <Form.Item name={`description_${lang.code}`} label={`Mô tả ngắn (${lang.name})`}>
                        <TextArea rows={3} placeholder="Mô tả tóm tắt..." />
                      </Form.Item>

                      <Form.Item name={`content_${lang.code}`} label={`Nội dung chi tiết (${lang.name})`}>
                        <TinyMCEEditor placeholder="Nội dung chi tiết..." height={400} />
                      </Form.Item>
                    </div>
                  ),
                };
              })}
            />
          </Col>

          <Col xs={24} md={9}>
            <Card title="Cấu hình & Thời gian" size="small" style={{ background: '#fafafa' }}>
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
                rules={[{ required: true, message: 'Bắt buộc' }]}
              >
                <Input placeholder="le-hoi-chua-huong-tich" />
              </Form.Item>

              <Form.Item
                name="image_url"
                label="Hình ảnh đại diện lễ hội"
                rules={[{ required: true, message: 'Vui lòng tải lên hình ảnh đại diện' }]}
              >
                <InputImageUpload />
              </Form.Item>

              <Form.Item name="attraction_id" label="Điểm du lịch liên kết">
                <Select
                  allowClear
                  showSearch
                  placeholder="Chọn điểm du lịch"
                  optionFilterProp="children"
                  options={attractions.map((a) => ({
                    value: a.id,
                    label: a.translations?.[0]?.name || a.id,
                  }))}
                />
              </Form.Item>

              <div style={{ borderTop: '1px solid #e8e8e8', paddingTop: 12, marginBottom: 12 }}>
                <Typography.Text strong style={{ display: 'block', marginBottom: 8, color: '#7c3aed' }}>
                  🌙 Ngày Âm lịch
                </Typography.Text>
                <Row gutter={8}>
                  <Col span={12}>
                    <Form.Item name="lunar_day" label="Ngày âm">
                      <InputNumber min={1} max={30} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="lunar_month" label="Tháng âm">
                      <InputNumber min={1} max={12} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              <div style={{ borderTop: '1px solid #e8e8e8', paddingTop: 12, marginBottom: 12 }}>
                <Typography.Text strong style={{ display: 'block', marginBottom: 8, color: '#ea580c' }}>
                  ☀️ Ngày Dương lịch
                </Typography.Text>
                <Form.Item name="solar_date">
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </div>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="is_annual" label="Lặp hằng năm" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="is_active" label="Hiển thị web" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>

              <Space direction="vertical" style={{ width: '100%', marginTop: 8 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  block
                  size="large"
                  loading={loading}
                >
                  Cập nhật lễ hội
                </Button>
              </Space>
            </Card>
          </Col>
        </Row>
      </Form>
    </Card>
  );
}
