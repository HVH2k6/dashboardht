import slugify from 'slugify';

/**
 * Chuỗi có chứa chữ cái thuộc hệ chữ viết khác Latin (Hàn, Nhật, Trung, Nga, Thái...) hay không.
 * Chỉ xét CHỮ CÁI: dấu câu Unicode (– “ ” …), số, khoảng trắng không làm chuỗi thành "phi Latin".
 * `langCode` không quyết định: bản dịch ja/ko chưa dịch vẫn chứa tên tiếng Việt → slug phải là ASCII.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const isNonLatin = (text: string, _langCode?: string): boolean =>
  /(?!\p{Script=Latin})\p{L}/u.test(text);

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
