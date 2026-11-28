import type { Notice } from '@/src/types/entities';

export type NoticeTabKey = 'all' | 'urgent' | 'exam' | 'admission' | 'admission_academic';
export type NoticeFilterTab = NoticeTabKey;

export const NOTICE_TABS: Array<{ key: NoticeTabKey; labelBn: string; labelEn: string }> = [
  { key: 'all', labelBn: 'সব বিজ্ঞপ্তি', labelEn: 'All' },
  { key: 'urgent', labelBn: 'জরুরি', labelEn: 'Urgent' },
  { key: 'exam', labelBn: 'পরীক্ষা ও ফলাফল', labelEn: 'Exam & Result' },
  { key: 'admission', labelBn: 'ভর্তি ও একাডেমিক', labelEn: 'Admission & Academic' },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatBanglaCalendarTile(isoDate: string): {
  monthBn: string;
  dayBn: string;
  yearBn: string;
  fullBn: string;
} {
  const datePart = (isoDate || '').slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) {
    return {
      monthBn: 'বিজ্ঞপ্তি',
      dayBn: '--',
      yearBn: '২০২৬',
      fullBn: isoDate,
    };
  }
  const year = Number(parts[0]);
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  const day = Number(parts[2]);

  const monthBn = BN_MONTHS[monthIdx] || 'নভেম্বর';
  const dayBn = toBanglaDigits(day);
  const yearBn = toBanglaDigits(year);

  return {
    monthBn,
    dayBn,
    yearBn,
    fullBn: `${dayBn} ${monthBn} ${yearBn}`,
  };
}

export function getNoticeCategoryKey(notice: Pick<Notice, 'title' | 'description'>): string {
  const text = `${notice.title} ${notice.description ?? ''}`.toLowerCase();
  if (/পরীক্ষা|রুটিন|ফলাফল|exam|result|admit|প্রবেশপত্র/.test(text)) return 'Exam';
  if (/ভর্তি|admission/.test(text)) return 'Admission';
  if (/ছুটি|holiday|বন্ধ/.test(text)) return 'Holiday';
  if (/অনুষ্ঠান|ক্রীড়া|event|প্রতিযোগিতা/.test(text)) return 'Event';
  if (/একাডেমিক|সিলেবাস|ক্লাস|academic/.test(text)) return 'Academic';
  return 'General';
}

export function getNoticeMemoNo(notice: Notice, fallbackIndex = 1): string {
  const cat = getNoticeCategoryKey(notice);
  const catMap: Record<string, string> = {
    Exam: 'পরীক্ষা',
    Admission: 'ভর্তি',
    Academic: 'একাডেমিক',
    Event: 'অনুষ্ঠান',
    Holiday: 'ছুটি',
    General: 'সাধারণ',
  };
  const seq = toBanglaDigits(String(70 + fallbackIndex).padStart(3, '0'));
  return `বিউতপ্রউবি/${catMap[cat] || 'সাধারণ'}/২০২৬/${seq}`;
}

export function getNoticeCategoryBn(categoryOrNotice: string | Notice): string {
  const key = typeof categoryOrNotice === 'string' ? categoryOrNotice : getNoticeCategoryKey(categoryOrNotice);
  const catMap: Record<string, string> = {
    Exam: 'পরীক্ষা ও ফলাফল',
    Admission: 'ভর্তি সংক্রান্ত',
    Academic: 'একাডেমিক',
    Event: 'অনুষ্ঠান',
    Holiday: 'ছুটি',
    General: 'সাধারণ',
  };
  return catMap[key] || 'সাধারণ';
}

export function filterNoticesByTabAndQuery(
  notices: Notice[],
  tab: NoticeTabKey,
  query: string
): Notice[] {
  const normalizedQuery = query.trim().toLowerCase();

  return notices.filter((notice) => {
    const cat = getNoticeCategoryKey(notice);
    if (tab === 'urgent' && !notice.isUrgent) return false;
    if (tab === 'exam' && cat !== 'Exam') return false;
    if ((tab === 'admission' || tab === 'admission_academic') && cat !== 'Admission' && cat !== 'Academic') {
      return false;
    }
    if (normalizedQuery) {
      return (
        notice.title.toLowerCase().includes(normalizedQuery) ||
        (notice.description ?? '').toLowerCase().includes(normalizedQuery)
      );
    }
    return true;
  });
}
