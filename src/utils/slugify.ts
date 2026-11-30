import slugify from 'slugify';

/**
 * Kiểm tra xem chuỗi hoặc mã ngôn ngữ có phải là phi Latin (Hàn, Nhật, Trung, Nga, Thái, Ả Rập...) hay không.
 */
export const isNonLatin = (text: string, langCode?: string): boolean => {
  if (langCode) {
    const nonLatinLangs = ['ko', 'ja', 'zh', 'ru', 'th', 'ar', 'hi', 'km', 'my', 'lo'];
    if (nonLatinLangs.includes(langCode.toLowerCase())) return true;
  }
  // Kiểm tra nếu có ký tự nằm ngoài bảng ký tự Latin (kể cả tiếng Việt có dấu)
  return /[^\u0000-ɏẠ-ỹ\s\d\-_.,!?:;'"()\[\]{}]/u.test(text);
};

/**
 * Giải mã chuỗi đã bị percent-encode (kể cả encode nhiều lần: %25EB → %EB → 리).
 */
const safeDecode = (text: string): string => {
  let current = text;
  for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(current); i++) {
    try {
      current = decodeURIComponent(current);
    } catch {
      break;
    }
  }
  return current;
};

/**
 * Slug Unicode: giữ nguyên chữ/số của mọi hệ chữ viết, thay mọi ký tự khác bằng dấu gạch ngang.
 */
const unicodeSlug = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Tạo slug dựa trên ngôn ngữ. Slug gửi lên server luôn ở dạng THÔ (chưa encode):
 * - Ngôn ngữ Latin (tiếng Việt, Anh, Pháp...): slug ASCII chữ thường (vd: le-hoi-den-cho-cui).
 * - Ngôn ngữ phi Latin (Hàn, Nhật, Trung...): giữ ký tự gốc (vd: 리그-오브-레전드).
 * Việc percent-encode chỉ do trình duyệt / khi dựng URL đảm nhận, KHÔNG lưu dạng %XX vào DB.
 */
export const generateSlug = (text: string, langCode?: string): string => {
  if (!text || !text.trim()) return '';
  const trimmed = safeDecode(text.trim());

  if (isNonLatin(trimmed, langCode)) {
    return unicodeSlug(trimmed);
  }

  const slugged = slugify(trimmed, { lower: true, strict: true, locale: 'vi' });
  if (slugged) return slugged;

  return unicodeSlug(trimmed);
};
