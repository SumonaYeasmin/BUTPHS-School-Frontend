'use client';

import Link from 'next/link';
import { Award, BookMarked, Calendar, CheckCircle2, Clock, Compass, HeartHandshake, MapPin, Mic, Music, Palette, Trophy, Users } from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { INSTITUTION_STARS, type StarFieldCategory } from '@/src/data/institutionStars';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { useState } from 'react';

const ACTIVITY_ITEMS: Record<string, {
  titleBn: string;
  titleEn: string;
  kicker: string;
  descriptionBn: string;
  image: string;
  scheduleBn: string;
  venueBn: string;
  coordinatorBn: string;
  highlightsBn: string[];
}> = {
  sports: {
    titleBn: 'বার্ষিক ক্রীড়া ও অ্যাথলেটিক্স',
    titleEn: 'Annual Sports & Athletics',
    kicker: 'সহশিক্ষা কার্যক্রম · সুস্থ দেহে সুস্থ মন',
    descriptionBn: 'বিদ্যালয়ের প্রশস্ত খেলার মাঠে বছরব্যাপী ফুটবল, ক্রিকেট, ভলিবল, ব্যাডমিন্টন এবং বার্ষিক আন্তঃহাউস অ্যাথলেটিক্স প্রতিযোগিতা অনুষ্ঠিত হয়।',
    image: SCHOOL_INFO.assets.sportsField,
    scheduleBn: 'প্রতি রবি ও বুধবার বিকাল ৩:৩০ – ৫:০০',
    venueBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় কেন্দ্রীয় খেলার মাঠ',
    coordinatorBn: 'ক্রীড়া শিক্ষক',
    highlightsBn: [
      'আন্তঃহাউস বার্ষিক ক্রীড়া সপ্তাহ (দৌড়, দীর্ঘ লাফ, উচ্চ লাফ ও গোলক নিক্ষেপ)',
      'উপজেলা ও জেলা পর্যায়ের গ্রীষ্মকালীন ও শীতকালীন স্কুল ফুটবল-ক্রিকেট টুর্নামেন্টে নিয়মিত অংশগ্রহণ',
      'ছাত্রীদের জন্য পৃথক ব্যাডমিন্টন, ক্যারম, হ্যান্ডবল ও দাবা অনুশীলন',
    ],
  },
  'cultural-programs': {
    titleBn: 'সাংস্কৃতিক ও জাতীয় দিবস উদযাপন',
    titleEn: 'Cultural Programs & National Celebrations',
    kicker: 'সহশিক্ষা কার্যক্রম · শুদ্ধ সংস্কৃতি ও মননশীলতা',
    descriptionBn: 'জাতীয় দিবসসমূহ যথাযোগ্য মর্যাদায় পালনসহ সংগীত, আবৃত্তি, নৃত্য, নাটক ও রচনা-চিত্রাঙ্কন প্রতিযোগিতার মাধ্যমে শিক্ষার্থীদের সৃজনশীল বিকাশ ঘটানো হয়।',
    image: SCHOOL_INFO.assets.debateCulture,
    scheduleBn: 'প্রতি বৃহস্পতিবার ৬ষ্ঠ পিরিয়ড (২:৩০ – ৩:১৫)',
    venueBn: 'বিদ্যালয় মিলনায়তন ও শহীদ মিনার প্রাঙ্গণ',
    coordinatorBn: 'সাংস্কৃতিক সমন্বয়ক',
    highlightsBn: [
      '২১ ফেব্রুয়ারি, ২৬ মার্চ, ১৬ ডিসেম্বর ও বাংলা নববর্ষ উপলক্ষে বিশেষ সাংস্কৃতিক অনুষ্ঠান',
      'রবীন্দ্র-নজরুল জয়ন্তী, কবিতা আবৃত্তি, দেশাত্মবোধক গান ও উপস্থিত বক্তৃতা',
      'উপজেলা ও জেলা জাতীয় শিক্ষা সপ্তাহে সাংস্কৃতিক বিভাগে অংশগ্রহণ',
    ],
  },
  scout: {
    titleBn: 'বাংলাদেশ স্কাউটস দল',
    titleEn: 'Bangladesh Scouts Unit',
    kicker: 'সহশিক্ষা কার্যক্রম · সেবা, শৃঙ্খলা ও নেতৃত্ব',
    descriptionBn: 'বিদ্যালয়ের স্কাউট দল নিয়মিত প্যারেড, প্রাথমিক চিকিৎসা, দুর্যোগ মোকাবিলা এবং সামাজিক সেবামূলক কার্যক্রমে সক্রিয় অংশগ্রহণ করে।',
    image: SCHOOL_INFO.assets.morningAssembly,
    scheduleBn: 'প্রতি বুধবার বিকাল ৩:৩০ – ৪:৪৫',
    venueBn: 'বিদ্যালয় প্যারেড গ্রাউন্ড',
    coordinatorBn: 'স্কাউট ইউনিট লিডার',
    highlightsBn: [
      'জাতীয় দিবসগুলোতে গার্ড অব অনার ও শৃঙ্খলা প্রদর্শন',
      'প্রাথমিক চিকিৎসা ও দুর্যোগ প্রস্তুতি প্রশিক্ষণ',
      'উপজেলা ও জেলা স্কাউট ক্যাম্পুরিতে অংশগ্রহণ',
    ],
  },
  'girls-guide': {
    titleBn: 'গার্লস গাইড ইউনিট',
    titleEn: 'Girls Guide Unit',
    kicker: 'সহশিক্ষা কার্যক্রম · আত্মবিশ্বাস ও সামাজিক নেতৃত্ব',
    descriptionBn: 'ছাত্রীদের নেতৃত্বগুণ, আত্মনির্ভরশীলতা, স্বাস্থ্যসচেতনতা এবং সামাজিক সেবামূলক দক্ষতা বিকাশে গার্লস গাইড ইউনিট সক্রিয় ভূমিকা পালন করে।',
    image: SCHOOL_INFO.assets.morningAssembly,
    scheduleBn: 'প্রতি বৃহস্পতিবার বিকাল ৩:১৫ – ৪:৩০',
    venueBn: 'বিদ্যালয় প্রাঙ্গণ',
    coordinatorBn: 'গার্লস গাইড ক্যাপ্টেন',
    highlightsBn: [
      'স্বাস্থ্যবিধি, প্রাথমিক চিকিৎসা ও আত্মরক্ষা প্রশিক্ষণ',
      'সামাজিক সচেতনতা ও বৃক্ষরোপণ কর্মসূচি',
      'বার্ষিক ক্যাম্পিং ও দলীয় নেতৃত্ব চর্চা',
    ],
  },
  'educational-tours': {
    titleBn: 'শিক্ষা সফর ও ঐতিহাসিক ভ্রমণ',
    titleEn: 'Educational & Study Tours',
    kicker: 'সহশিক্ষা কার্যক্রম · অভিজ্ঞতাভিত্তিক শিক্ষা',
    descriptionBn: 'শ্রেণিকক্ষের বাইরের বাস্তব জ্ঞান অর্জনের লক্ষ্যে প্রতি বছর ঐতিহাসিক, বৈজ্ঞানিক ও প্রাকৃতিক দর্শনীয় স্থানে শিক্ষা সফরের আয়োজন করা হয়।',
    image: SCHOOL_INFO.assets.campusHero,
    scheduleBn: 'বার্ষিক শীতকালীন শিক্ষাবর্ষে আয়োজিত',
    venueBn: 'জাতীয় জাদুঘর, বিজ্ঞান জাদুঘর ও ঐতিহাসিক স্থানসমূহ',
    coordinatorBn: 'শিক্ষা সফর সমন্বয় কমিটি',
    highlightsBn: [
      'শিক্ষকদের তত্ত্বাবধানে নিরাপদ ও সুশৃঙ্খল ভ্রমণ',
      'ভ্রমণ শেষে শিক্ষার্থীদের ভ্রমণ অভিজ্ঞতা ও প্রতিবেদন উপস্থাপন',
      'ইতিহাস, বিজ্ঞান ও সংস্কৃতির সাথে সরাসরি পরিচিতি',
    ],
  },
};

const CLUB_ITEMS: Record<string, {
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  image: string;
  advisorBn: string;
  scheduleBn: string;
  membersCountBn: string;
  activitiesBn: string[];
}> = {
  sports: {
    titleBn: 'বিঝারী উপসী ক্রীড়া ক্লাব',
    titleEn: 'BUTPHS Sports & Athletics Club',
    descriptionBn: 'দলগত শৃঙ্খলা, শারীরিক সুস্থতা এবং আন্তঃস্কুল ক্রীড়া প্রতিযোগিতায় বিদ্যালয়ের প্রতিনিধিত্ব করতে নিবেদিত শিক্ষার্থী ক্রীড়া ক্লাব।',
    image: SCHOOL_INFO.assets.sportsField,
    advisorBn: 'ক্রীড়া শিক্ষক',
    scheduleBn: 'রবি ও বুধবার বিকাল ৩:৩০ – ৫:০০',
    membersCountBn: '৯৫+ সক্রিয় সদস্য',
    activitiesBn: [
      'ফুটবল, ক্রিকেট, ভলিবল ও ব্যাডমিন্টন টিম গঠন ও নিয়মিত অনুশীলন',
      'আন্তঃশ্রেণি প্রীতি ম্যাচ এবং বার্ষিক অ্যাথলেটিক্স প্রশিক্ষণ',
      'দাবা ও ইনডোর গেমস প্রতিযোগিতা আয়োজন',
    ],
  },
  'debate-speech': {
    titleBn: 'যুক্তি ও বিতর্ক ক্লাব',
    titleEn: 'Debate & Public Speaking Club',
    descriptionBn: 'যুক্তিবাদী চিন্তা, বাংলা ও ইংরেজি উপস্থিত বক্তৃতা এবং সংসদীয় বিতর্ক চর্চার মাধ্যমে শিক্ষার্থীদের বাগ্মিতা ও আত্মবিশ্বাস গড়ে তোলা।',
    image: SCHOOL_INFO.assets.debateCulture,
    advisorBn: 'বাংলা ও ইংরেজি বিভাগীয় শিক্ষকবৃন্দ',
    scheduleBn: 'প্রতি বৃহস্পতিবার দুপুর ২:৩০ – ৪:০০',
    membersCountBn: '৬৫+ সক্রিয় সদস্য',
    activitiesBn: [
      'সাপ্তাহিক সংসদীয় ও সনাতনী বিতর্ক কর্মশালা',
      'উপজেলা ও জেলা পর্যায়ের জাতীয় স্কুল বিতর্ক প্রতিযোগিতায় অংশগ্রহণ',
      'ইংরেজি স্পোকেন ও নির্ধারিত/উপস্থিত বক্তৃতা অনুশীলন',
    ],
  },
  cultural: {
    titleBn: 'সৃজনশীল সাংস্কৃতিক ও সাহিত্য ক্লাব',
    titleEn: 'Cultural, Arts & Literature Club',
    descriptionBn: 'সংগীত, কবিতা আবৃত্তি, চারুকলা, নাট্যচর্চা এবং দেয়ালিকা প্রকাশনার মাধ্যমে বিদ্যালয়ের সাংস্কৃতিক ঐতিহ্য সমৃদ্ধ করা।',
    image: SCHOOL_INFO.assets.morningAssembly,
    advisorBn: 'সাংস্কৃতিক উপদেষ্টা',
    scheduleBn: 'প্রতি মঙ্গলবার বিকাল ৩:১৫ – ৪:১৫',
    membersCountBn: '৮০+ সক্রিয় সদস্য',
    activitiesBn: [
      'দেশাত্মবোধক গান, রবীন্দ্র-নজরুল সংগীত ও দলীয় আবৃত্তি অনুশীলন',
      'চিত্রাঙ্কন, ক্যালিগ্রাফি ও দেয়ালিকা “কিশলয়” অলংকরণ',
      'বার্ষিক সাংস্কৃতিক অনুষ্ঠান ও জাতীয় দিবস মঞ্চ পরিবেশনা',
    ],
  },
};

export function ButphsActivityDetailView({ slug }: { slug: string }) {
  const { data: homeData } = useGetPublicWebsiteHomeQuery();
  const base = ACTIVITY_ITEMS[slug] || ACTIVITY_ITEMS.sports;
  const liveEvent = (homeData?.events ?? []).find(
    (e) => e.id === slug || (e.category?.name ?? '').toLowerCase() === slug.toLowerCase(),
  );
  const item = liveEvent
    ? {
        ...base,
        titleBn: liveEvent.title || base.titleBn,
        descriptionBn: liveEvent.description || base.descriptionBn,
        image: resolveMediaUrl(liveEvent.image) || base.image,
        venueBn: liveEvent.venue || base.venueBn,
      }
    : base;
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-bn">
      <div className="bg-surface border border-border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
        <div className="lg:col-span-5 h-64 lg:h-auto bg-surface-muted">
          <img src={item.image} alt={item.titleBn} className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
          <p className="text-sm font-semibold text-secondary">{item.kicker}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary">{item.titleBn}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{item.descriptionBn}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-sm">
            <div className="bg-surface-muted border border-border rounded-xl p-3 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-secondary shrink-0" />
              <span>{item.scheduleBn}</span>
            </div>
            <div className="bg-surface-muted border border-border rounded-xl p-3 flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span>{item.venueBn}</span>
            </div>
          </div>
          <ul className="space-y-2 pt-2">
            {item.highlightsBn.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-foreground/90">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ButphsClubDetailView({ slug }: { slug: string }) {
  const { data: homeData } = useGetPublicWebsiteHomeQuery();
  const base = CLUB_ITEMS[slug] || CLUB_ITEMS['debate-speech'];
  const liveEvent = (homeData?.events ?? []).find(
    (e) => e.id === slug || (e.category?.name ?? '').toLowerCase() === slug.toLowerCase(),
  );
  const club = liveEvent
    ? {
        ...base,
        titleBn: liveEvent.title || base.titleBn,
        descriptionBn: liveEvent.description || base.descriptionBn,
        image: resolveMediaUrl(liveEvent.image) || base.image,
      }
    : base;
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-bn">
      <div className="bg-surface border border-border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
        <div className="lg:col-span-5 h-64 lg:h-auto bg-surface-muted">
          <img src={club.image} alt={club.titleBn} className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
          <p className="text-sm font-semibold text-secondary">শিক্ষার্থী সহশিক্ষা ক্লাব</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary">{club.titleBn}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{club.descriptionBn}</p>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="px-3 py-1.5 rounded-lg bg-tint-blue text-primary font-semibold">
              {club.membersCountBn}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-surface-muted border border-border text-primary">
              {club.scheduleBn}
            </span>
          </div>
          <ul className="space-y-2 pt-2">
            {club.activitiesBn.map((act) => (
              <li key={act} className="flex items-start gap-2 text-sm text-foreground/90">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ButphsStarsPage() {
  const { data: homeData } = useGetPublicWebsiteHomeQuery();
  const [category, setCategory] = useState<StarFieldCategory>('ALL');
  const categories: StarFieldCategory[] = [
    'ALL',
    'চিকিৎসা ও গবেষণা',
    'প্রকৌশল ও প্রযুক্তি',
    'প্রশাসন ও ব্যাংকিং',
    'শিক্ষা ও একাডেমিয়া',
  ];
  const cmsStars = (homeData?.achievements ?? []).map((a) => ({
    id: `cms-${a.id}`,
    nameBn: a.personName || a.title,
    sscBatchBn: a.batch || (a.achievedAt ? String(new Date(a.achievedAt).getFullYear()) : a.type),
    groupBn: a.type,
    fieldCategory: 'শিক্ষা ও একাডেমিয়া' as StarFieldCategory,
    currentPositionBn: a.title,
    organizationBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
    quoteBn: a.description ?? '',
    achievementBn: a.title,
    photoUrl: resolveMediaUrl(a.image) || SCHOOL_INFO.assets.campusHero,
  }));
  const allStars = [...cmsStars, ...INSTITUTION_STARS];
  const filtered = category === 'ALL'
    ? allStars
    : allStars.filter((s) => s.fieldCategory === category);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 font-bn">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-sm font-semibold text-secondary">কৃতি শিক্ষার্থী ও অ্যালামনাই</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary mt-1">
            আমাদের প্রতিষ্ঠানের গর্বিত নক্ষত্রবৃন্দ
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#102A78] text-white'
                  : 'bg-surface border border-border text-primary hover:border-secondary'
              }`}
            >
              {cat === 'ALL' ? 'সকল ক্ষেত্র' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((star) => (
          <article key={star.id} className="bg-surface border border-border rounded-2xl overflow-hidden flex flex-col shadow-xs">
            <div className="h-52 bg-surface-muted relative">
              <img src={star.photoUrl} alt={star.nameBn} className="w-full h-full object-cover object-top" />
              <span className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded-md bg-[#102A78]/90 text-[#E2C15A] text-sm font-semibold">
                {star.sscBatchBn} · {star.groupBn}
              </span>
            </div>
            <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-secondary">{star.fieldCategory}</p>
                <h2 className="text-base font-bold text-primary">{star.nameBn}</h2>
                <p className="text-sm font-medium text-foreground/85">{star.currentPositionBn}</p>
                <p className="text-sm text-muted-foreground">{star.organizationBn}</p>
                <p className="text-sm text-muted-foreground pt-2 italic">“{star.quoteBn}”</p>
              </div>
              <div className="pt-3 border-t border-border flex items-start gap-1.5 text-sm text-muted-foreground">
                <Award className="w-4 h-4 text-[#C4A449] shrink-0 mt-0.5" />
                <span>{star.achievementBn}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
