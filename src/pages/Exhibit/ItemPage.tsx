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
  Row,
  Col,
  InputNumber,
  Divider,
  Tabs,
} from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SoundOutlined,
  QrcodeOutlined,
  AppstoreAddOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import { generateSlug, isNonLatin } from '../../utils/slugify';
import InputImageUpload from '../../components/InputImageUpload';
import { vbeeVoices } from '../../utils/const';

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function ExhibitItemPage() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [spaceInfo, setSpaceInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState('vi');
  const [activeZoneTab, setActiveZoneTab] = useState('vi');
  // Vị trí (index) của giọng đang được tạo bằng Vbee, null nếu không tạo
  const [generatingIndex, setGeneratingIndex] = useState<number | null>(null);

  const [form] = Form.useForm();
  const [zoneForm] = Form.useForm();

 

  const fetchData = async () => {
    setLoading(true);
    try {
      const [spaceRes, itemsRes, zonesRes, langRes] = (await Promise.all([
        axiosClient.get(`/admin/exhibits/${spaceId}`),
        axiosClient.get(`/admin/exhibits/items?space_id=${spaceId}`),
        axiosClient.get(`/admin/exhibits/zones?space_id=${spaceId}`),
        axiosClient.get('/languages'),
      ])) as any;

      if (spaceRes.success) setSpaceInfo(spaceRes.data);
      if (itemsRes.success) setItems(itemsRes.data);
      if (zonesRes.success) setZones(zonesRes.data);
      if (langRes.success)
        setLanguages(langRes.data.filter((l: any) => l.is_active));
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi tải dữ liệu hiện vật');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (spaceId) fetchData();
  }, [spaceId]);

  const handleOpenModal = (record?: any) => {
    setEditingItem(record || null);
    setActiveTab('vi');
    if (record) {
      // Dữ liệu cũ chỉ có 1 giọng ở các cột audio_url... → coi là giọng tiếng Việt
      const audios =
        Array.isArray(record.audios) && record.audios.length > 0
          ? record.audios
          : record.audio_url
            ? [
                {
                  language_code: 'vi',
                  voice_code: record.voice_code,
                  voice_name: record.voice_name,
                  audio_url: record.audio_url,
                  audio_duration: record.audio_duration,
                },
              ]
            : [];
      const initialValues: any = {
        code: record.code,
        zone_id: record.zone_id,
        image_url: record.image_url,
        period: record.period,
        material: record.material,
        audios,
        position: record.position || 0,
        is_active: record.is_active,
      };

      record.translations?.forEach((t: any) => {
        initialValues[`name_${t.language_code}`] = t.name;
        initialValues[`slug_${t.language_code}`] =
          t.slug || (t.name ? generateSlug(t.name, t.language_code) : '');
        initialValues[`summary_${t.language_code}`] = t.summary;
        initialValues[`content_text_${t.language_code}`] = t.content_text;
      });

      form.setFieldsValue(initialValues);
    } else {
      form.resetFields();
      form.setFieldsValue({
        audios: [],
        position: items.length + 1,
        is_active: true,
      });
    }
    setIsModalOpen(true);
  };

  const handleItemNameChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    langCode: string,
  ) => {
    const val = e.target.value;
    const slugVal = generateSlug(val, langCode);
    form.setFieldsValue({ [`slug_${langCode}`]: slugVal });
  };

  const handleRegenerateItemSlug = (langCode: string) => {
    const nameVal = form.getFieldValue(`name_${langCode}`);
    if (nameVal) {
      const slugVal = generateSlug(nameVal, langCode);
      form.setFieldsValue({ [`slug_${langCode}`]: slugVal });
      message.success(`Đã cập nhật slug hiện vật cho ngôn ngữ [${langCode}]`);
    } else {
      message.warning(`Vui lòng nhập tên hiện vật (${langCode}) trước`);
    }
  };

  // Tên giọng hiển thị cho khách: bỏ emoji và phần mô tả trong ngoặc của label
  const voiceDisplayName = (voiceCode?: string) => {
    const label = vbeeVoices.find((v) => v.value === voiceCode)?.label;
    if (!label) return voiceCode || 'Vbee Voice';
    return label.replace(/^[^\p{L}]+/u, '').replace(/\s*\(.*\)\s*$/, '').trim() || label;
  };

  const voiceOptionsFor = (langCode?: string) =>
    vbeeVoices.filter((v) => !langCode || v.language === langCode);

  // Đổi ngôn ngữ của một giọng → chọn sẵn giọng Vbee đầu tiên của ngôn ngữ đó
  const handleAudioLanguageChange = (index: number, langCode: string) => {
    const audios = [...(form.getFieldValue('audios') || [])];
    const first = voiceOptionsFor(langCode)[0];
    audios[index] = {
      ...audios[index],
      language_code: langCode,
      voice_code: first?.value,
      voice_name: first ? voiceDisplayName(first.value) : audios[index]?.voice_name,
      audio_url: undefined,
      audio_duration: undefined,
    };
    form.setFieldsValue({ audios });
  };

  const handleAudioVoiceChange = (index: number, voiceCode: string) => {
    const audios = [...(form.getFieldValue('audios') || [])];
    audios[index] = { ...audios[index], voice_code: voiceCode, voice_name: voiceDisplayName(voiceCode) };
    form.setFieldsValue({ audios });
  };

  // Tạo giọng đọc qua Vbee TTS từ bài thuyết minh đúng ngôn ngữ của giọng đó
  const handleGenerateVoice = async (index: number) => {
    const audio = form.getFieldValue(['audios', index]) || {};
    const langCode = audio.language_code || 'vi';
    const langName = languages.find((l) => l.code === langCode)?.name || langCode;
    const content = form.getFieldValue(`content_text_${langCode}`);
    const voiceCode = audio.voice_code;

    if (!voiceCode) {
      message.warning('Vui lòng chọn giọng đọc trước');
      return;
    }
    if (!content || content.trim().length === 0) {
      setActiveTab(langCode);
      message.warning(`Vui lòng nhập bài thuyết minh (${langName}) trước khi tạo giọng đọc!`);
      return;
    }

    setGeneratingIndex(index);
    try {
      const res: any = await axiosClient.post('/admin/tts/vbee', {
        text: content,
        voiceCode,
        speed: 1.0,
      });

      if (res.success && res.audioUrl) {
        message.success(`⚡ Đã tạo giọng ${voiceDisplayName(voiceCode)} (${langName})`);
        const audios = [...(form.getFieldValue('audios') || [])];
        audios[index] = {
          ...audios[index],
          audio_url: res.audioUrl,
          audio_duration: res.duration || audios[index]?.audio_duration || null,
          voice_name: audios[index]?.voice_name || voiceDisplayName(voiceCode),
        };
        form.setFieldsValue({ audios });
      } else {
        message.error(res.message || 'Không thể tạo âm thanh từ Vbee');
      }
    } catch (error: any) {
      message.error(error.message || 'Lỗi kết nối API Vbee');
    } finally {
      setGeneratingIndex(null);
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      const translations = languages.map((lang) => {
        const nameVal = values[`name_${lang.code}`] || values.name_vi;
        const slugVal =
          values[`slug_${lang.code}`] ||
          (nameVal ? generateSlug(nameVal, lang.code) : null);
        return {
          language_code: lang.code,
          name: nameVal,
          slug: slugVal,
          summary: values[`summary_${lang.code}`] || null,
          content_text: values[`content_text_${lang.code}`] || '',
        };
      });

      const payload = {
        space_id: spaceId,
        zone_id: values.zone_id || null,
        code: values.code,
        image_url: values.image_url,
        period: values.period || null,
        material: values.material || null,
        // Chỉ gửi các giọng đã có file âm thanh
        audios: (values.audios || [])
          .filter((a: any) => a?.audio_url)
          .map((a: any) => ({
            id: a.id,
            language_code: a.language_code || 'vi',
            voice_code: a.voice_code || null,
            voice_name: a.voice_name || null,
            audio_url: a.audio_url,
            audio_duration: a.audio_duration || null,
          })),
        position: values.position || 0,
        is_active: values.is_active,
        translations,
      };

      if (editingItem) {
        await axiosClient.put(
          `/admin/exhibits/items/${editingItem.id}`,
          payload,
        );
        message.success('Cập nhật hiện vật thành công!');
      } else {
        await axiosClient.post('/admin/exhibits/items', payload);
        message.success('Thêm hiện vật thành công!');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi lưu hiện vật');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res: any = await axiosClient.delete(`/admin/exhibits/items/${id}`);
      if (res.success) {
        message.success('Đã xóa hiện vật');
        fetchData();
      }
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi xóa');
    }
  };

  // Thêm nhanh gian trưng bày mới
  const handleCreateZone = async (values: any) => {
    try {
      const translations = languages.map((lang) => ({
        language_code: lang.code,
        name: values[`name_${lang.code}`] || values.name_vi,
      }));

      const res: any = await axiosClient.post('/admin/exhibits/zones', {
        space_id: spaceId,
        position: values.position || zones.length + 1,
        translations,
      });

      if (res.success) {
        message.success('Tạo gian trưng bày thành công!');
        setIsZoneModalOpen(false);
        zoneForm.resetFields();
        const zonesRes: any = await axiosClient.get(
          `/admin/exhibits/zones?space_id=${spaceId}`,
        );
        if (zonesRes.success) {
          setZones(zonesRes.data);
          form.setFieldsValue({ zone_id: res.data?.id });
        }
      }
    } catch (error: any) {
      message.error(error.message || 'Lỗi khi tạo gian trưng bày');
    }
  };

  const columns = [
    {
      title: 'Mã QR',
      dataIndex: 'code',
      key: 'code',
      width: 110,
      render: (code: string) => (
        <Tag color='volcano' icon={<QrcodeOutlined />}>
          {code}
        </Tag>
      ),
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'image_url',
      key: 'image_url',
      width: 80,
      render: (url: string) =>
        url ? (
          <img
            src={url}
            alt='item'
            style={{
              width: 60,
              height: 45,
              objectFit: 'cover',
              borderRadius: 4,
              border: '1px solid #f0f0f0',
            }}
          />
        ) : (
          '-'
        ),
    },
    {
      title: 'Tên hiện vật',
      key: 'name',
      render: (_: any, r: any) => {
        const viTrans = r.translations?.find(
          (t: any) => t.language_code === 'vi',
        );
        const mainName = viTrans?.name || r.translations?.[0]?.name || r.code;
        return (
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{mainName}</div>
            <div
              style={{
                marginTop: 4,
                display: 'flex',
                gap: 4,
                flexWrap: 'wrap',
              }}
            >
              {r.translations?.map((t: any) => (
                <Tag
                  key={t.language_code}
                  color='purple'
                  style={{ fontSize: 11, padding: '0 4px', margin: 0 }}
                >
                  {t.language_code.toUpperCase()}
                </Tag>
              ))}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Gian trưng bày',
      key: 'zone',
      render: (_: any, r: any) => {
        const zoneTrans = r.zone?.translations?.find(
          (t: any) => t.language_code === 'vi',
        );
        return (
          zoneTrans?.name ||
          r.zone?.translations?.[0]?.name || <Tag>Chưa phân gian</Tag>
        );
      },
    },
    {
      title: 'Niên đại / Chất liệu',
      key: 'period_material',
      render: (_: any, r: any) => (
        <span style={{ fontSize: 12 }}>
          {r.period && (
            <span
              style={{ color: '#d97706', display: 'block', fontWeight: 500 }}
            >
              {r.period}
            </span>
          )}
          {r.material && <span style={{ color: '#78716c' }}>{r.material}</span>}
        </span>
      ),
    },
    {
      title: 'Thuyết minh Vbee',
      key: 'audio',
      render: (_: any, r: any) => {
        const audios: any[] =
          Array.isArray(r.audios) && r.audios.length > 0
            ? r.audios
            : r.audio_url
              ? [{ language_code: 'vi' }]
              : [];
        if (audios.length === 0) return <Tag color='default'>Chưa có</Tag>;
        const langs = Array.from(new Set(audios.map((a) => a.language_code || 'vi')));
        return (
          <Space size={4} wrap>
            <Tag color='green' icon={<SoundOutlined />} style={{ margin: 0 }}>
              {audios.length} giọng
            </Tag>
            {langs.map((l) => (
              <Tag key={l} style={{ margin: 0, fontSize: 11 }}>
                {String(l).toUpperCase()}
              </Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 140,
      render: (_: any, record: any) => (
        <Space size='small'>
          <Button
            icon={<EditOutlined />}
            size='small'
            onClick={() => handleOpenModal(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title='Xóa hiện vật này?'
            onConfirm={() => handleDelete(record.id)}
            okText='Xóa'
            cancelText='Hủy'
          >
            <Button
              type='primary'
              danger
              icon={<DeleteOutlined />}
              size='small'
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/exhibits')}
            style={{ marginRight: 16 }}
          >
            Trở lại
          </Button>
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Quản lý Hiện vật trong tủ kính
            </Title>
            <Text type='secondary'>
              {spaceInfo?.translations?.[0]?.name || spaceInfo?.slug} (
              {items.length} hiện vật)
            </Text>
          </div>
        </div>
        <Space>
          <Button
            icon={<AppstoreAddOutlined />}
            onClick={() => setIsZoneModalOpen(true)}
          >
            Thêm gian mới
          </Button>
          <Button
            type='primary'
            icon={<PlusOutlined />}
            onClick={() => handleOpenModal()}
            size='large'
          >
            Thêm hiện vật mới
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={items}
        rowKey='id'
        loading={loading}
      />

      {/* MODAL THÊM / SỬA HIỆN VẬT ĐA NGÔN NGỮ */}
      <Modal
        title={
          editingItem ? 'Chỉnh sửa hiện vật' : 'Thêm hiện vật mới vào tủ kính'
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText='Lưu hiện vật'
        cancelText='Hủy'
        width={860}
      >
        <Form form={form} layout='vertical' onFinish={handleSubmit}>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name='code'
                label='Mã hiện vật (In mã QR)'
                rules={[{ required: true, message: 'VD: ND-001' }]}
              >
                <Input placeholder='VD: ND-001' />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name='zone_id' label='Chọn Gian trưng bày'>
                <Select
                  allowClear
                  placeholder='Chọn gian trưng bày...'
                  options={zones.map((z) => ({
                    value: z.id,
                    label: z.translations?.[0]?.name || `Gian ${z.position}`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name='position' label='Thứ tự hiển thị'>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name='period' label='Niên đại lịch sử'>
                <Input placeholder='VD: Thế kỷ XIX / Năm 1871' />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name='material' label='Chất liệu chế tác'>
                <Input placeholder='VD: Giấy dó, gỗ sa thạch...' />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name='image_url'
            label='Hình ảnh hiện vật (Chụp sắc nét)'
            rules={[
              { required: true, message: 'Vui lòng tải lên ảnh hiện vật' },
            ]}
          >
            <InputImageUpload />
          </Form.Item>

          <Divider style={{ margin: '12px 0' }} />

          {/* TABS ĐA NGÔN NGỮ CHO HIỆN VẬT */}
          <Typography.Text
            strong
            style={{ display: 'block', marginBottom: 8, color: '#4338ca' }}
          >
            🌐 Nội dung hiện vật đa ngôn ngữ:
          </Typography.Text>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={languages.map((lang) => {
              const isNonLat = isNonLatin('', lang.code);
              return {
                key: lang.code,
                label: (
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    {lang.flag_icon && (
                      <img
                        src={lang.flag_icon}
                        alt={lang.name}
                        style={{ width: 18, height: 18, objectFit: 'contain' }}
                      />
                    )}
                    <span>{lang.name}</span>
                  </div>
                ),
                children: (
                  <div style={{ marginTop: 8 }}>
                    <Form.Item
                      name={`name_${lang.code}`}
                      label={`Tên hiện vật (${lang.name})`}
                      rules={
                        lang.code === 'vi'
                          ? [
                              {
                                required: true,
                                message:
                                  'Vui lòng nhập tên hiện vật tiếng Việt',
                              },
                            ]
                          : []
                      }
                    >
                      <Input
                        placeholder={
                          lang.code === 'vi'
                            ? 'VD: Bản Kiều Liễu Văn Đường cổ (1871)...'
                            : `Tên hiện vật (${lang.name})...`
                        }
                        onChange={(e) => handleItemNameChange(e, lang.code)}
                      />
                    </Form.Item>

                    <Form.Item
                      name={`slug_${lang.code}`}
                      label={
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            width: '100%',
                            alignItems: 'center',
                          }}
                        >
                          <span>Đường dẫn tĩnh (Slug - {lang.name})</span>
                          <Button
                            type='link'
                            size='small'
                            icon={<SyncOutlined />}
                            onClick={() => handleRegenerateItemSlug(lang.code)}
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
                      <Input
                        placeholder={
                          isNonLat
                            ? 'Tự động tạo %EB%A6%AC%EA%B7%B8... từ tên'
                            : 'tu-dong-tao-slug'
                        }
                      />
                    </Form.Item>

                    <Form.Item
                      name={`summary_${lang.code}`}
                      label={`Mô tả tóm tắt (${lang.name})`}
                    >
                      <Input
                        placeholder={`Câu giới thiệu ngắn về hiện vật (${lang.name})...`}
                      />
                    </Form.Item>

                    <Form.Item
                      name={`content_text_${lang.code}`}
                      label={`Bài thuyết minh chi tiết (${lang.name}) - Dùng để đọc & tạo audio`}
                      rules={
                        lang.code === 'vi'
                          ? [
                              {
                                required: true,
                                message: 'Vui lòng nhập nội dung thuyết minh',
                              },
                            ]
                          : []
                      }
                    >
                      <TextArea
                        rows={5}
                        placeholder={`Nhập đầy đủ câu chuyện, giá trị lịch sử của món đồ (${lang.name})...`}
                      />
                    </Form.Item>
                  </div>
                ),
              };
            })}
          />

          {/* KHỐI TÍCH HỢP VBEE AIVOICE */}
          <Card
            size='small'
            style={{
              background: '#fef3c7',
              borderColor: '#f59e0b',
              marginTop: 12,
              marginBottom: 16,
              borderRadius: 8,
            }}
          >
            <div style={{ marginBottom: 10 }}>
              <Text strong style={{ color: '#b45309' }}>
                <SoundOutlined style={{ marginRight: 6 }} />
                Giọng thuyết minh (Vbee AI Voice)
              </Text>
              <div style={{ fontSize: 12, color: '#92400e', marginTop: 2 }}>
                Mỗi hiện vật có thể có nhiều giọng. Khách dùng tiếng Việt nghe các giọng tiếng Việt; khách
                dùng ngôn ngữ khác nghe giọng đúng ngôn ngữ đó, nếu không có thì giọng tiếng Anh, sau cùng là
                giọng tiếng Việt. Giọng
                được tạo từ bài thuyết minh của đúng ngôn ngữ đã chọn.
              </div>
            </div>

            <Form.List name='audios'>
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name }) => (
                    <Form.Item key={key} noStyle shouldUpdate>
                      {() => {
                        const audio = form.getFieldValue(['audios', name]) || {};
                        const voiceOptions = voiceOptionsFor(audio.language_code);
                        return (
                          <Card
                            size='small'
                            style={{ marginBottom: 10, borderColor: '#fcd34d' }}
                            title={
                              <span style={{ fontSize: 13 }}>
                                Giọng {name + 1}
                                {audio.voice_name ? ` · ${audio.voice_name}` : ''}
                                {audio.audio_url ? (
                                  <Tag color='green' style={{ marginLeft: 8 }}>
                                    Đã có audio
                                  </Tag>
                                ) : (
                                  <Tag style={{ marginLeft: 8 }}>Chưa tạo</Tag>
                                )}
                              </span>
                            }
                            extra={
                              <Space size='small'>
                                <Button
                                  type='primary'
                                  size='small'
                                  style={{ backgroundColor: '#d97706' }}
                                  loading={generatingIndex === name}
                                  disabled={generatingIndex !== null && generatingIndex !== name}
                                  onClick={() => handleGenerateVoice(name)}
                                >
                                  {audio.audio_url ? 'Tạo lại' : 'Tạo giọng đọc'}
                                </Button>
                                <Popconfirm
                                  title='Xoá giọng này?'
                                  onConfirm={() => remove(name)}
                                  okText='Xoá'
                                  cancelText='Huỷ'
                                >
                                  <Button size='small' danger icon={<DeleteOutlined />} />
                                </Popconfirm>
                              </Space>
                            }
                          >
                            <Form.Item name={[name, 'id']} hidden>
                              <Input />
                            </Form.Item>
                            <Row gutter={12}>
                              <Col span={7}>
                                <Form.Item
                                  name={[name, 'language_code']}
                                  label='Ngôn ngữ'
                                  rules={[{ required: true, message: 'Chọn ngôn ngữ' }]}
                                  style={{ marginBottom: 8 }}
                                >
                                  <Select
                                    options={languages.map((l) => ({ value: l.code, label: l.name }))}
                                    onChange={(v) => handleAudioLanguageChange(name, v)}
                                  />
                                </Form.Item>
                              </Col>
                              <Col span={11}>
                                <Form.Item
                                  name={[name, 'voice_code']}
                                  label='Giọng Vbee'
                                  style={{ marginBottom: 8 }}
                                  extra={
                                    voiceOptions.length === 0
                                      ? 'Chưa có giọng Vbee cho ngôn ngữ này — dán link MP3 bên dưới'
                                      : undefined
                                  }
                                >
                                  <Select
                                    allowClear
                                    options={voiceOptions.map((v) => ({ value: v.value, label: v.label }))}
                                    onChange={(v) => handleAudioVoiceChange(name, v)}
                                  />
                                </Form.Item>
                              </Col>
                              <Col span={6}>
                                <Form.Item
                                  name={[name, 'audio_duration']}
                                  label='Thời lượng (giây)'
                                  style={{ marginBottom: 8 }}
                                >
                                  <InputNumber min={0} style={{ width: '100%' }} />
                                </Form.Item>
                              </Col>
                            </Row>
                            <Row gutter={12}>
                              <Col span={9}>
                                <Form.Item
                                  name={[name, 'voice_name']}
                                  label='Tên giọng hiển thị cho khách'
                                  style={{ marginBottom: 8 }}
                                >
                                  <Input placeholder='VD: Duy Phương' />
                                </Form.Item>
                              </Col>
                              <Col span={15}>
                                <Form.Item
                                  name={[name, 'audio_url']}
                                  label='Link file âm thanh'
                                  style={{ marginBottom: 8 }}
                                >
                                  <Input placeholder='Tự điền sau khi tạo, hoặc dán link MP3' />
                                </Form.Item>
                              </Col>
                            </Row>
                            {audio.audio_url && (
                              <audio
                                controls
                                preload='none'
                                src={audio.audio_url}
                                style={{ width: '100%', height: 36 }}
                              />
                            )}
                          </Card>
                        );
                      }}
                    </Form.Item>
                  ))}
                  <Button
                    type='dashed'
                    block
                    icon={<PlusOutlined />}
                    onClick={() => {
                      // Mặc định theo ngôn ngữ của tab nội dung đang mở
                      const lang = activeTab || 'vi';
                      const first = voiceOptionsFor(lang)[0];
                      add({
                        language_code: lang,
                        voice_code: first?.value,
                        voice_name: first ? voiceDisplayName(first.value) : undefined,
                      });
                    }}
                  >
                    Thêm giọng thuyết minh
                  </Button>
                </>
              )}
            </Form.List>
          </Card>

          <Form.Item
            name='is_active'
            label='Trạng thái hiển thị'
            valuePropName='checked'
          >
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* MODAL TẠO NHANH GIAN TRƯNG BÀY */}
      <Modal
        title='Thêm Gian trưng bày mới'
        open={isZoneModalOpen}
        onCancel={() => setIsZoneModalOpen(false)}
        onOk={() => zoneForm.submit()}
        okText='Tạo gian'
        cancelText='Hủy'
        width={560}
      >
        <Form
          form={zoneForm}
          layout='vertical'
          onFinish={handleCreateZone}
          initialValues={{ position: zones.length + 1 }}
        >
          <Tabs
            activeKey={activeZoneTab}
            onChange={setActiveZoneTab}
            items={languages.map((lang) => ({
              key: lang.code,
              label: (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {lang.flag_icon && (
                    <img
                      src={lang.flag_icon}
                      alt={lang.name}
                      style={{ width: 16, height: 16, objectFit: 'contain' }}
                    />
                  )}
                  <span>{lang.name}</span>
                </div>
              ),
              children: (
                <div style={{ marginTop: 8 }}>
                  <Form.Item
                    name={`name_${lang.code}`}
                    label={`Tên gian (${lang.name})`}
                    rules={
                      lang.code === 'vi'
                        ? [
                            {
                              required: true,
                              message: 'Nhập tên gian tiếng Việt',
                            },
                          ]
                        : []
                    }
                  >
                    <Input
                      placeholder={
                        lang.code === 'vi'
                          ? 'VD: Gian 1 - Thời niên thiếu Nguyễn Du'
                          : `Tên gian (${lang.name})...`
                      }
                    />
                  </Form.Item>
                </div>
              ),
            }))}
          />
          <Form.Item name='position' label='Thứ tự gian'>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
