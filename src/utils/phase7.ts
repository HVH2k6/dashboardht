/** Nhãn & tiện ích dùng chung cho các trang admin Phase 7 (dịch vụ, HDV, đặt chỗ, đánh giá).
 *  Component hiển thị (KindTag, BookingStatusTag) nằm ở components/Phase7Tags.tsx. */

export const SERVICE_KINDS: Record<string, { label: string; color: string; icon: string }> = {
  stay: { label: 'Lưu trú', color: 'blue', icon: '🏨' },
  food: { label: 'Ăn uống', color: 'orange', icon: '🍽️' },
  transport: { label: 'Di chuyển', color: 'green', icon: '🚗' },
  tour: { label: 'Tour', color: 'purple', icon: '🗺️' },
  essential: { label: 'Thiết yếu', color: 'default', icon: '🏪' },
};

export const BOOKING_STATUS: Record<string, { label: string; color: string }> = {
  pending: { label: 'Đang chờ', color: 'orange' },
  confirmed: { label: 'Đã xác nhận', color: 'green' },
  completed: { label: 'Hoàn thành', color: 'blue' },
  rejected: { label: 'Từ chối', color: 'red' },
  cancelled: { label: 'Đã huỷ', color: 'default' },
};

export const GUIDE_SESSIONS: Record<string, string> = {
  morning: 'Buổi sáng',
  afternoon: 'Buổi chiều',
  all_day: 'Cả ngày',
  multi_day: 'Nhiều ngày',
};

export const LANGUAGE_NAMES: Record<string, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
  ru: 'Русский',
  fr: 'Français',
  de: 'Deutsch',
  th: 'ไทย',
};

export const vnd = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? `${n.toLocaleString('vi-VN')} đ` : 'Liên hệ';
};

export const formatDate = (value: unknown) => {
  if (!value) return '—';
  const d = new Date(value as string);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('vi-VN');
};

export const formatDateTime = (value: unknown) => {
  if (!value) return '—';
  const d = new Date(value as string);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
};

/** Website công khai (để mở trang dịch vụ / HDV). Đặt VITE_SITE_URL nếu khác VITE_API_URL. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Dạng phản hồi danh sách có phân trang của các API admin Phase 7. */
export interface PagedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  last_page: number;
  message?: string;
  [key: string]: unknown;
}

export const errorMessage = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' && error.message) {
    return error.message;
  }
  return fallback;
};
