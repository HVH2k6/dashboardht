import { useEffect, useState } from 'react';
import { Alert, Col, Form, Input, InputNumber, Modal, Row, Select, Typography, message } from 'antd';
import axiosClient from '../../api/axiosClient';
import InputImageUpload from '../../components/InputImageUpload';
import { LANGUAGE_NAMES, errorMessage } from '../../utils/phase7';

export interface EditableGuide {
  id: string;
  full_name: string;
  profile_avatar_url?: string | null;
  account_avatar_url?: string | null;
  phone: string;
  email?: string | null;
  card_number?: string | null;
  card_type?: string | null;
  bio?: string | null;
  experience_years: number;
  daily_rate: number;
  half_day_rate: number;
  languages: string[];
  areas: string[];
  specialties: string[];
}

export type GuideProfileValues = Omit<EditableGuide, 'id' | 'profile_avatar_url' | 'account_avatar_url'> & { avatar_url: string };

const CARD_TYPES = ['Nội địa', 'Quốc tế', 'Tại điểm'];
const vndFormatter = (v?: number | string) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const vndParser = (v?: string) => Number((v || '').replace(/\D/g, '')) as unknown as 0;

/** Admin sửa hồ sơ HDV: ảnh đại diện, thông tin liên hệ, thẻ, giá, ngôn ngữ, khu vực, giới thiệu. */
export default function GuideEditModal({
  guide,
  onClose,
  onSaved,
}: {
  guide: EditableGuide | null;
  onClose: () => void;
  onSaved: (id: string, values: GuideProfileValues) => void;
}) {
  const [form] = Form.useForm<GuideProfileValues>();
  const [saving, setSaving] = useState(false);
  const avatar = Form.useWatch('avatar_url', form);

  useEffect(() => {
    if (!guide) return;
    form.setFieldsValue({
      avatar_url: guide.profile_avatar_url || '',
      full_name: guide.full_name,
      phone: guide.phone,
      email: guide.email || '',
      card_number: guide.card_number || '',
      card_type: guide.card_type || 'Nội địa',
      bio: guide.bio || '',
      experience_years: guide.experience_years,
      daily_rate: guide.daily_rate,
      half_day_rate: guide.half_day_rate,
      languages: guide.languages,
      areas: guide.areas,
      specialties: guide.specialties,
    });
  }, [guide, form]);

  const submit = async () => {
    if (!guide) return;
    const values = await form.validateFields();
    setSaving(true);
    try {
      const res = (await axiosClient.patch(`/admin/guides/${guide.id}`, values)) as { success?: boolean };
      if (res.success) {
        message.success('Đã lưu hồ sơ HDV');
        onSaved(guide.id, values);
        onClose();
      }
    } catch (error) {
      message.error(errorMessage(error, 'Không thể lưu hồ sơ'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Sửa hồ sơ: ${guide?.full_name ?? ''}`}
      open={!!guide}
      onCancel={onClose}
      onOk={submit}
      okText="Lưu thay đổi"
      cancelText="Huỷ"
      confirmLoading={saving}
      width={760}
      destroyOnHidden
      forceRender
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 12 }}>
        <Row gutter={20}>
          <Col xs={24} md={9}>
            <Form.Item
              name="avatar_url"
              label="Ảnh đại diện"
              rules={[{ pattern: /^(https:\/\/\S+)?$/, message: 'Link ảnh phải bắt đầu bằng https://' }]}
              extra={
                !avatar && guide?.account_avatar_url
                  ? 'Đang để trống: website dùng ảnh tài khoản của HDV.'
                  : 'Ảnh vuông, rõ mặt hiển thị đẹp nhất.'
              }
            >
              <InputImageUpload />
            </Form.Item>
            {!avatar && guide?.account_avatar_url && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: -8 }}>
                <img src={guide.account_avatar_url} alt="" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Ảnh tài khoản hiện tại
                </Typography.Text>
              </div>
            )}
          </Col>
          <Col xs={24} md={15}>
            <Form.Item name="full_name" label="Họ tên" rules={[{ required: true, min: 2, message: 'Nhập họ tên (ít nhất 2 ký tự)' }]}>
              <Input maxLength={120} />
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="phone" label="Điện thoại" rules={[{ required: true, min: 6, message: 'Nhập số điện thoại' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
                  <Input maxLength={200} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="card_number" label="Số thẻ HDV">
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="card_type" label="Loại thẻ">
                  <Select options={CARD_TYPES.map((v) => ({ value: v, label: v }))} />
                </Form.Item>
              </Col>
            </Row>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} md={8}>
            <Form.Item name="experience_years" label="Kinh nghiệm (năm)" rules={[{ required: true }]}>
              <InputNumber min={0} max={80} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} md={8}>
            <Form.Item name="daily_rate" label="Giá cả ngày (đ)" rules={[{ required: true }]}>
              <InputNumber min={0} max={1e9} step={50000} style={{ width: '100%' }} formatter={vndFormatter} parser={vndParser} />
            </Form.Item>
          </Col>
          <Col xs={12} md={8}>
            <Form.Item name="half_day_rate" label="Giá nửa ngày (đ)" rules={[{ required: true }]}>
              <InputNumber min={0} max={1e9} step={50000} style={{ width: '100%' }} formatter={vndFormatter} parser={vndParser} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="languages" label="Ngôn ngữ" rules={[{ required: true, type: 'array', min: 1, message: 'Chọn ít nhất một ngôn ngữ' }]}>
          <Select mode="multiple" options={Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label }))} />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}>
            <Form.Item name="areas" label="Khu vực" extra="Gõ rồi nhấn Enter để thêm">
              <Select mode="tags" tokenSeparators={[',']} open={false} suffixIcon={null} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="specialties" label="Chủ đề" extra="Gõ rồi nhấn Enter để thêm">
              <Select mode="tags" tokenSeparators={[',']} open={false} suffixIcon={null} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="bio" label="Giới thiệu">
          <Input.TextArea rows={4} maxLength={5000} showCount />
        </Form.Item>

        <Alert type="info" showIcon message="Thay đổi hiển thị ngay trên trang hồ sơ HDV của website." />
      </Form>
    </Modal>
  );
}
