import React, { useRef, useState } from 'react';
import { Button, Spin, message, Typography, Space, Tooltip, Modal, Input } from 'antd';
import {
  UploadOutlined,
  DeleteOutlined,
  EyeOutlined,
  SwapOutlined,
  LinkOutlined,
  LoadingOutlined,
} from '@ant-design/icons';
import axios from 'axios';

interface InputImageUploadProps {
  value?: string;
  onChange?: (url: string) => void;
  aspectRatio?: string;
  disabled?: boolean;
}

export const InputImageUpload: React.FC<InputImageUploadProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [urlModalVisible, setUrlModalVisible] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.error('Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WEBP, GIF)');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      message.error('Dung lượng ảnh vượt quá 15MB');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);

    setLoading(true);
    try {
      // Thử endpoint proxy vite trước (/upload-api/api/v1/image-upload)
      let res;
      try {
        res = await axios.post('/upload-api/api/v1/image-upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } catch (proxyErr) {
        // Fallback trực tiếp nếu không qua proxy
        res = await axios.post('https://anhviafb.com/api/v1/image-upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (res.data && res.data.success && res.data.image_url) {
        onChange?.(res.data.image_url);
        message.success('Tải ảnh lên thành công!');
      } else {
        message.error(res.data?.message || 'Không thể upload ảnh, vui lòng thử lại.');
      }
    } catch (err: any) {
      console.error('Upload failed:', err);
      const errMsg = err.response?.data?.message || err.message || 'Lỗi khi upload ảnh.';
      message.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUpload(file);
    }
    e.target.value = '';
  };

  const handleRemove = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange?.('');
  };

  const handleManualUrlSubmit = () => {
    if (!manualUrl.trim()) {
      message.warning('Vui lòng nhập link ảnh hợp lệ');
      return;
    }
    onChange?.(manualUrl.trim());
    setUrlModalVisible(false);
    setManualUrl('');
  };

  return (
    <div style={{ width: '100%' }}>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        disabled={disabled}
      />

      {/* Trường hợp: Đang tải ảnh lên */}
      {loading && (
        <div
          style={{
            height: 180,
            border: '2px dashed #1677ff',
            borderRadius: 10,
            backgroundColor: '#f0f7ff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          <Spin indicator={<LoadingOutlined style={{ fontSize: 32, color: '#1677ff' }} spin />} />
          <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
            Đang tải ảnh lên máy chủ lưu trữ...
          </Typography.Text>
        </div>
      )}

      {/* Trường hợp: Chưa có ảnh và không đang tải */}
      {!value && !loading && (
        <div
          onClick={() => !disabled && fileInputRef.current?.click()}
          style={{
            minHeight: 180,
            border: '2px dashed #d9d9d9',
            borderRadius: 10,
            backgroundColor: '#fafafa',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            cursor: disabled ? 'not-allowed' : 'pointer',
            transition: 'all 0.25s ease',
          }}
          onMouseEnter={(e) => {
            if (!disabled) {
              e.currentTarget.style.borderColor = '#1677ff';
              e.currentTarget.style.backgroundColor = '#f6faff';
            }
          }}
          onMouseLeave={(e) => {
            if (!disabled) {
              e.currentTarget.style.borderColor = '#d9d9d9';
              e.currentTarget.style.backgroundColor = '#fafafa';
            }
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              backgroundColor: '#e6f4ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <UploadOutlined style={{ fontSize: 24, color: '#1677ff' }} />
          </div>
          <Typography.Text strong style={{ fontSize: 14, color: '#262626' }}>
            Nhấn để tải ảnh lên
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 4 }}>
            Định dạng JPG, PNG, WEBP tối đa 15MB
          </Typography.Text>

          <Button
            type="link"
            size="small"
            icon={<LinkOutlined />}
            onClick={(e) => {
              e.stopPropagation();
              setUrlModalVisible(true);
            }}
            style={{ marginTop: 8, fontSize: 12 }}
          >
            Hoặc nhập URL ảnh
          </Button>
        </div>
      )}

      {/* Trường hợp: Đã có ảnh */}
      {value && !loading && (
        <div
          style={{
            position: 'relative',
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid #e8e8e8',
            backgroundColor: '#fff',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
        >
          <div
            style={{
              height: 200,
              width: '100%',
              backgroundColor: '#f5f5f5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <img
              src={value}
              alt="Preview"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
              onError={(e) => {
                // Hiển thị fallback nếu ảnh lỗi
                (e.target as HTMLImageElement).src =
                  'https://placehold.co/600x400?text=Khong+the+tai+anh';
              }}
            />
          </div>

          <div
            style={{
              padding: '8px 12px',
              backgroundColor: '#fff',
              borderTop: '1px solid #f0f0f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Typography.Text
              ellipsis
              style={{ maxWidth: '55%', fontSize: 12, color: '#8c8c8c' }}
              title={value}
            >
              {value}
            </Typography.Text>

            <Space size="small">
              <Tooltip title="Xem ảnh gốc">
                <Button
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => setPreviewVisible(true)}
                />
              </Tooltip>
              <Tooltip title="Đổi ảnh khác">
                <Button
                  size="small"
                  icon={<SwapOutlined />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                />
              </Tooltip>
              <Tooltip title="Xóa ảnh">
                <Button
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={handleRemove}
                  disabled={disabled}
                />
              </Tooltip>
            </Space>
          </div>
        </div>
      )}

      {/* Modal xem trước ảnh */}
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        centered
        width={720}
      >
        <img alt="preview modal" style={{ width: '100%', marginTop: 24, borderRadius: 8 }} src={value} />
      </Modal>

      {/* Modal nhập link URL trực tiếp */}
      <Modal
        title="Nhập URL hình ảnh"
        open={urlModalVisible}
        onOk={handleManualUrlSubmit}
        onCancel={() => setUrlModalVisible(false)}
        okText="Áp dụng"
        cancelText="Hủy"
        centered
      >
        <div style={{ marginTop: 16 }}>
          <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>
            Dán đường dẫn trực tiếp (URL) của hình ảnh từ internet:
          </Typography.Paragraph>
          <Input
            placeholder="https://example.com/image.jpg"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            onPressEnter={handleManualUrlSubmit}
          />
        </div>
      </Modal>
    </div>
  );
};

export default InputImageUpload;
