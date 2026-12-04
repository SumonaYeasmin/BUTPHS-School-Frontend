'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  Shirt,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';
import { formatNumber } from '@/src/lib/formatters';
import { cn } from '@/src/lib/utils/cn';
import type { AcademicDocument } from '@/src/types/entities';

type DocTab = 'STUDENT_RULES' | 'PARENT_GUIDELINES' | 'DRESS_CODE' | 'CURRICULUM';

interface GuidelineSection {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  points: string[];
}

interface UniformCardSpec {
  id: 'boys' | 'girls';
  groupLabel: string;
  title: string;
  headerBgClass: string;
  swatches: Array<{ label: string; hex: string; border?: boolean }>;
  items: Array<{ part: string; detail: string }>;
}

const DOC_TABS: Array<{
  key: DocTab;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'STUDENT_RULES',
    label: 'শিক্ষার্থীর আচরণবিধি',
    shortDesc: 'উপস্থিতি, শৃঙ্খলা ও পরীক্ষা নীতি',
    icon: ShieldCheck,
  },
  {
    key: 'PARENT_GUIDELINES',
    label: 'অভিভাবক নির্দেশিকা',
    shortDesc: 'সমন্বয়, হাজিরা ও যোগাযোগ',
    icon: Users,
  },
  {
    key: 'DRESS_CODE',
    label: 'পোশাক রীতি (ড্রেস কোড)',
    shortDesc: 'ছাত্র ও ছাত্রী নির্ধারিত ইউনিফর্ম',
    icon: Shirt,
  },
  {
    key: 'CURRICULUM',
    label: 'পাঠ্যক্রম নির্দেশিকা',
    shortDesc: '৬ষ্ঠ–১০ম এনসিটিবি ও মূল্যায়ন',
    icon: BookOpen,
  },
];

const KEY_HIGHLIGHTS = [
  { label: 'ন্যূনতম উপস্থিতি', value: '৮০%' },
  { label: 'পাস নম্বর (প্রতি অংশে)', value: '৩৩%' },
  { label: 'ইউনিফর্ম ও আইডি কার্ড', value: 'বাধ্যতামূলক' },
  { label: 'ক্যাম্পাসে মোবাইল ফোন', value: 'সম্পূর্ণ নিষিদ্ধ' },
];

/**
 * বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ের নির্দেশিকা কনটেন্ট।
 * ভবিষ্যতে কোনো নিয়ম বা পোশাকের তথ্য পরিবর্তন করতে চাইলে নিচের সেকশনগুলোতে সরাসরি টেক্সট আপডেট করলেই হবে।
 */
const GUIDELINE_SECTIONS: Record<Exclude<DocTab, 'DRESS_CODE'>, GuidelineSection[]> = {
  STUDENT_RULES: [
    {
      id: 'attendance-punctuality',
      title: '১. উপস্থিতি ও সময়ানুবর্তিতা',
      subtitle: 'প্রাত্যহিক সমাবেশ ও নিয়মিত শ্রেণি উপস্থিতির নিয়মাবলি',
      icon: Clock,
      accentClass: 'bg-primary/10 text-primary',
      points: [
        'নির্ধারিত সময়ের পূর্বে বিদ্যালয়ে উপস্থিত হয়ে প্রাত্যহিক সমাবেশে (অ্যাসেম্বলি) অংশগ্রহণ বাধ্যতামূলক।',
        'বার্ষিক পরীক্ষায় অংশগ্রহণের জন্য শিক্ষাবর্ষে ন্যূনতম ৮০% শ্রেণি উপস্থিতি নিশ্চিত করতে হবে।',
        'অসুস্থতা বা জরুরি কারণে অনুপস্থিত থাকলে পরবর্তী কার্যদিবসে অভিভাবকের স্বাক্ষরিত ছুটির আবেদনপত্র শ্রেণিশিক্ষকের নিকট জমা দিতে হবে।',
        'ছুটির ঘণ্টা বাজার পূর্বে শ্রেণিশিক্ষক বা প্রধান শিক্ষকের লিখিত অনুমতি ব্যতীত কোনো শিক্ষার্থী বিদ্যালয় প্রাঙ্গণ ত্যাগ করতে পারবে না।',
      ],
    },
    {
      id: 'campus-discipline',
      title: '২. শ্রেণিকক্ষ, ল্যাব ও ক্যাম্পাস শৃঙ্খলা',
      subtitle: 'শিক্ষার পরিবেশ ও প্রাতিষ্ঠানিক সম্পদ সংরক্ষণ',
      icon: ShieldCheck,
      accentClass: 'bg-success/10 text-success',
      points: [
        'বিদ্যালয় প্রাঙ্গণে মোবাইল ফোন, স্মার্টওয়াচ বা অননুমোদিত ইলেকট্রনিক ডিভাইস বহন ও ব্যবহার সম্পূর্ণ নিষিদ্ধ।',
        'শিক্ষকমণ্ডলী, কর্মকর্তা-কর্মচারী ও সহপাঠীদের প্রতি সর্বদা শালীন, বিনয়ী ও সৌজন্যমূলক আচরণ প্রদর্শন করতে হবে।',
        'শ্রেণিকক্ষের আসবাবপত্র, বিজ্ঞান গবেষণাগার, আইসিটি ল্যাব ও পাঠাগারের উপকরণ যত্নসহকারে ব্যবহার করতে হবে; ইচ্ছাকৃত কোনো ক্ষতির জন্য ক্ষতিপূরণ প্রযোজ্য হবে।',
        'ক্যাম্পাস, বারান্দা ও শ্রেণিকক্ষ পরিষ্কার-পরিচ্ছন্ন রাখা এবং নির্ধারিত স্থানে আবর্জনা ফেলা প্রত্যেক শিক্ষার্থীর দায়িত্ব।',
      ],
    },
    {
      id: 'exam-hall-rules',
      title: '৩. পরীক্ষা হলের নিয়মাবলি',
      subtitle: 'সুষ্ঠু ও নকলমুক্ত পরীক্ষার পরিবেশ বজায় রাখা',
      icon: FileText,
      accentClass: 'bg-info/10 text-info',
      points: [
        'পরীক্ষা শুরু হওয়ার অন্তত ১৫ মিনিট পূর্বে প্রবেশপত্র ও প্রয়োজনীয় শিক্ষা উপকরণসহ নির্ধারিত আসন গ্রহণ করতে হবে।',
        'পরীক্ষার হলে কোনো প্রকার অসদুপায় অবলম্বন বা অননুমোদিত কাগজ/ডিভাইস বহন করলে সংশ্লিষ্ট বিষয়ের পরীক্ষা বাতিলসহ শৃঙ্খলাভঙ্গের ব্যবস্থা গ্রহণ করা হবে।',
      ],
    },
  ],
  PARENT_GUIDELINES: [
    {
      id: 'digital-communication',
      title: '১. উপস্থিতি ও ডিজিটাল যোগাযোগ',
      subtitle: 'বিদ্যালয়ের সাথে নিয়মিত তথ্য আদান-প্রদান',
      icon: Users,
      accentClass: 'bg-primary/10 text-primary',
      points: [
        'অনুপস্থিতি ও প্রাতিষ্ঠানিক জরুরি বার্তা (SMS/কল) নিয়মিত পাওয়ার জন্য অভিভাবকের নিবন্ধিত মোবাইল নম্বরটি সচল রাখুন; নম্বর পরিবর্তিত হলে দ্রুত বিদ্যালয় অফিসে অবহিত করুন।',
        'সন্তানের অসুস্থতা বা অনিবার্য ছুটির ক্ষেত্রে অভিভাবকের স্বাক্ষরসহ লিখিত আবেদনপত্র পাঠানো নিশ্চিত করুন।',
        'বিদ্যালয়ের ওয়েবসাইটের নোটিশ বোর্ড, পরীক্ষার রুটিন, অনলাইন ফলাফল ও একাডেমিক ক্যালেন্ডার নিয়মিত পর্যবেক্ষণ করুন।',
      ],
    },
    {
      id: 'parent-teacher-sync',
      title: '২. অভিভাবক-শিক্ষক সমন্বয়',
      subtitle: 'শিক্ষার্থীর একাডেমিক উন্নতি পর্যালোচনা',
      icon: HeartHandshake,
      accentClass: 'bg-success/10 text-success',
      points: [
        'অর্ধবার্ষিক ও বার্ষিক পরীক্ষার ফলাফল প্রকাশের পর নির্ধারিত অভিভাবক সমাবেশে উপস্থিত থেকে সন্তানের অগ্রগতি সম্পর্কে শ্রেণিশিক্ষকের সাথে মতবিনিময় করুন।',
        'পাঠদান চলাকালীন সরাসরি শ্রেণিকক্ষে প্রবেশ না করে জরুরি প্রয়োজনে অফিস কক্ষে বা প্রধান শিক্ষকের মাধ্যমে যোগাযোগ করার অনুরোধ করা হচ্ছে।',
      ],
    },
    {
      id: 'home-care',
      title: '৩. ঘরোয়া পাঠাভ্যাস ও নিয়মানুবর্তিতা',
      subtitle: 'দৈনন্দিন প্রস্তুতি ও স্বাস্থ্যসচেতনতা',
      icon: Sparkles,
      accentClass: 'bg-info/10 text-info',
      points: [
        'সন্তানকে পরিষ্কার-পরিচ্ছন্ন পূর্ণাঙ্গ বিদ্যালয় ইউনিফর্ম ও পরিচয়পত্র (ID Card) পরিধান করে সময়মতো বিদ্যালয়ে পাঠান।',
        'বাসায় নিয়মিত পাঠাভ্যাস, পর্যাপ্ত বিশ্রাম এবং স্বাস্থ্যসম্মত ঘরোয়া টিফিন প্রদানে যত্নশীল হোন।',
      ],
    },
  ],
  CURRICULUM: [
    {
      id: 'curriculum-structure',
      title: '১. শ্রেণিভিত্তিক শিক্ষাক্রম কাঠামো (৬ষ্ঠ–১০ম)',
      subtitle: 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (এনসিটিবি) অনুসৃত পাঠদান',
      icon: GraduationCap,
      accentClass: 'bg-primary/10 text-primary',
      points: [
        'ষষ্ঠ থেকে অষ্টম শ্রেণি: বাংলা, ইংরেজি, গণিত, সাধারণ বিজ্ঞান, বাংলাদেশ ও বিশ্বপরিচয়, তথ্য ও যোগাযোগ প্রযুক্তি, ধর্ম ও নৈতিক শিক্ষা এবং কৃষি/গার্হস্থ্য শিক্ষা।',
        'নবম ও দশম শ্রেণি (এসএসসি স্তর): আবশ্যিক বিষয়সমূহের পাশাপাশি বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা — এই তিনটি বিভাগের অধীনে মাধ্যমিক ও উচ্চমাধ্যমিক শিক্ষা বোর্ড নির্ধারিত পাঠ্যসূচি অনুসরণ।',
        'সকল শ্রেণিতে এনসিটিবি অনুমোদিত সরকারি পাঠ্যবই, আধুনিক শ্রেণিকক্ষ ও ব্যবহারিক ল্যাব সুবিধার মাধ্যমে পাঠদান পরিচালনা করা হয়।',
      ],
    },
    {
      id: 'assessment-promotion',
      title: '২. মূল্যায়ন, পরীক্ষা ও প্রমোশন নীতিমালা',
      subtitle: 'বার্ষিক পরীক্ষা পদ্ধতি ও উত্তীর্ণের শর্তাবলি',
      icon: Award,
      accentClass: 'bg-success/10 text-success',
      points: [
        'প্রতি শিক্ষাবর্ষে দুটি প্রধান পরীক্ষা (অর্ধবার্ষিক ও বার্ষিক) এবং দশম শ্রেণির পরীক্ষার্থীদের জন্য নির্বাচনি (টেস্ট) ও মডেল টেস্ট অনুষ্ঠিত হয়।',
        'তত্ত্বীয় (সৃজনশীল ও বহুনির্বাচনি) এবং বিজ্ঞান/আইসিটি বিষয়ের ব্যবহারিক অংশে পৃথকভাবে নির্ধারিত ন্যূনতম ৩৩% নম্বর অর্জন আবশ্যক।',
        'সকল বিষয়ে ন্যূনতম পাস নম্বর, নিয়মিত শ্রেণি উপস্থিতি ও সার্বিক মূল্যায়নের ভিত্তিতে পরবর্তী শ্রেণিতে উত্তীর্ণ করা হয়।',
      ],
    },
  ],
};

const TAB_NOTICES: Record<DocTab, { label: string; text: string }> = {
  STUDENT_RULES: {
    label: 'জরুরি শৃঙ্খলা সতর্কতা',
    text: 'বিদ্যালয় প্রাঙ্গণে মোবাইল ফোন বহন এবং পরীক্ষা হলে যেকোনো অসদুপায় অবলম্বন সম্পূর্ণ নিষিদ্ধ — এই নিয়ম ভঙ্গ করলে প্রাতিষ্ঠানিক শাস্তিমূলক ব্যবস্থা গ্রহণ করা হয়।',
  },
  PARENT_GUIDELINES: {
    label: 'অভিভাবকদের প্রতি বিশেষ অনুরোধ',
    text: 'বিদ্যালয়ের ডিজিটাল হাজিরা ও এসএমএস সেবা সচল রাখতে শিক্ষার্থীর ভর্তি/প্রোফাইলে অভিভাবকের বর্তমান সচল মোবাইল নম্বরটি সর্বদা হালনাগাদ রাখুন।',
  },
  DRESS_CODE: {
    label: 'সাপ্তাহিক পরিদর্শন',
    text: 'প্রতিদিনের প্রাত্যহিক সমাবেশে শিক্ষার্থীদের পূর্ণাঙ্গ ইউনিফর্ম, পরিষ্কার জুতা, আইডি কার্ড ও পরিচ্ছন্নতা পর্যবেক্ষণ করা হয়।',
  },
  CURRICULUM: {
    label: 'বোর্ড নির্দেশনা অনুসরণ',
    text: 'সকল শ্রেণির পাঠদান ও মূল্যায়ন প্রক্রিয়া শিক্ষা মন্ত্রণালয় ও মাধ্যমিক ও উচ্চমাধ্যমিক শিক্ষা বোর্ড, ঢাকার সর্বশেষ পরিপত্র অনুযায়ী পরিচালিত হয়।',
  },
};

const UNIFORM_CARDS: UniformCardSpec[] = [
  {
    id: 'boys',
    groupLabel: 'ছাত্রদের নির্ধারিত পোশাক',
    title: 'সাদা শার্ট ও নেভি ব্লু প্যান্ট',
    headerBgClass: 'bg-[#102A78] text-white',
    swatches: [
      { label: 'শার্ট: সাদা', hex: '#FFFFFF', border: true },
      { label: 'প্যান্ট: নেভি ব্লু', hex: '#1B2A5B' },
    ],
    items: [
      {
        part: 'শার্ট',
        detail: 'সাদা রঙের হাফ বা ফুল হাতা শার্ট (বাম পকেটে বিদ্যালয়ের মনোগ্রামযুক্ত ব্যাজ)।',
      },
      {
        part: 'প্যান্ট',
        detail: 'নেভি ব্লু রঙের পরিপাটি ফুল প্যান্ট।',
      },
      {
        part: 'বেল্ট ও জুতা',
        detail: 'কালো রঙের সাধারণ বেল্ট, পরিষ্কার কালো জুতা ও সাদা মোজা।',
      },
      {
        part: 'শীতকালীন পোশাক',
        detail: 'শীতকালে নেভি ব্লু রঙের সোয়েটার বা কার্ডিগান পরিধান করতে হবে।',
      },
    ],
  },
  {
    id: 'girls',
    groupLabel: 'ছাত্রীদের নির্ধারিত পোশাক',
    title: 'সবুজ ফ্রক ও সাদা পায়জামা',
    headerBgClass: 'bg-[#15803D] text-white',
    swatches: [
      { label: 'ফ্রক: সবুজ', hex: '#15803D' },
      { label: 'পায়জামা: সাদা', hex: '#FFFFFF', border: true },
    ],
    items: [
      {
        part: 'ফ্রক',
        detail: 'সবুজ রঙের নির্ধারিত স্কুল ফ্রক (প্রাতিষ্ঠানিক নিয়ম অনুযায়ী মনোগ্রাম ব্যাজসহ)।',
      },
      {
        part: 'পায়জামা ও ওড়না',
        detail: 'সাদা রঙের পায়জামা এবং সাদা ওড়না / স্কার্ফ।',
      },
      {
        part: 'জুতা ও চুল',
        detail: 'পরিষ্কার সাদা কেডস বা কালো জুতা, সাদা মোজা এবং পরিচ্ছন্নভাবে বাঁধা চুল।',
      },
      {
        part: 'শীতকালীন পোশাক',
        detail: 'শীতকালে নেভি ব্লু বা সবুজ রঙের সোয়েটার পরিধান করা যাবে।',
      },
    ],
  },
];

const GENERAL_DRESS_RULES: string[] = [
  'সকল ছাত্র-ছাত্রীর জন্য বিদ্যালয়ের নির্ধারিত পরিচয়পত্র (ID Card) গলায় পরিধান করা বাধ্যতামূলক।',
  'বিদ্যালয়ের ইউনিফর্ম সর্বদা পরিষ্কার-পরিচ্ছন্ন ও ইস্ত্রি করা হতে হবে; নখ ও চুল পরিপাটি রাখতে হবে।',
  'নিয়মিত ক্লাস, পরীক্ষা ও যেকোনো প্রাতিষ্ঠানিক অনুষ্ঠানে পূর্ণাঙ্গ নির্ধারিত পোশাক ছাড়া অংশগ্রহণ করা যাবে না।',
];

export function PublicGuidelinesPage() {
  const [tab, setTab] = useState<DocTab>('STUDENT_RULES');
  const { data: db } = useGetPublicWebsiteAcademicsQuery();

  const publishedDbDocs = useMemo<AcademicDocument[]>(() => {
    const all = db?.academicDocuments ?? [];
    return all.filter((d) => d.type === tab && d.isPublished !== false);
  }, [db?.academicDocuments, tab]);

  const schoolName = db?.schoolProfile?.name || 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়';
  const activeNotice = TAB_NOTICES[tab];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8 font-bn">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'একাডেমিক নির্দেশিকা'}</span>
      </nav>

      {/* Hero Overview Banner */}
      <Card className="p-6 sm:p-8 bg-gradient-to-br from-primary/[0.05] via-surface to-surface border-primary/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{'প্রাতিষ্ঠানিক বিধিমালা ও নির্দেশিকা'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight leading-snug">
              {'একাডেমিক নির্দেশিকা, আচরণবিধি ও পোশাক রীতি'}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
              {`${schoolName}-এর শিক্ষার্থী ও অভিভাবকদের জন্য শৃঙ্খলা, উপস্থিতি, নির্ধারিত স্কুল ইউনিফর্ম এবং এনসিটিবি পাঠ্যক্রম সংক্রান্ত পূর্ণাঙ্গ নীতিমালা।`}
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            {KEY_HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="p-4 rounded-[var(--radius-lg)] bg-surface border border-border shadow-2xs space-y-1"
              >
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p className="text-lg sm:text-xl font-bold text-primary tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Interactive 4-Card Category Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {DOC_TABS.map(({ key, label, shortDesc, icon: Icon }) => {
          const isActive = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'p-4 rounded-[var(--radius-lg)] border text-left transition-all flex items-start gap-3.5 cursor-pointer',
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-surface border-border hover:border-primary/40 hover:bg-surface-muted/40'
              )}
            >
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                  isActive ? 'bg-white/15 text-white' : 'bg-primary/10 text-primary'
                )}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className={cn('text-base font-bold leading-snug', isActive ? 'text-white' : 'text-foreground')}>
                  {label}
                </p>
                <p
                  className={cn(
                    'text-sm mt-1 leading-snug',
                    isActive ? 'text-white/85' : 'text-muted-foreground'
                  )}
                >
                  {shortDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {tab === 'DRESS_CODE' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {UNIFORM_CARDS.map((card) => (
              <Card key={card.id} className="overflow-hidden border-border">
                <div className={cn('px-6 py-5 flex flex-wrap items-center justify-between gap-3', card.headerBgClass)}>
                  <div>
                    <p className="text-sm font-semibold text-white/85">
                      {card.groupLabel}
                    </p>
                    <h2 className="text-xl font-bold text-white mt-0.5">{card.title}</h2>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                    <Shirt className="w-5 h-5 text-white" aria-hidden="true" />
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-border">
                    {card.swatches.map((sw) => (
                      <span
                        key={sw.label}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold bg-surface-muted border border-border text-foreground"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: sw.hex,
                            border: sw.border ? '1px solid #94a3b8' : undefined,
                          }}
                          aria-hidden="true"
                        />
                        {sw.label}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {card.items.map((item) => (
                      <div
                        key={item.part}
                        className="p-4 rounded-[var(--radius)] bg-surface-muted/35 border border-border/80 flex items-start gap-3"
                      >
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="text-base leading-relaxed">
                          <span className="font-bold text-foreground block">{item.part}</span>
                          <span className="text-muted-foreground">{item.detail}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6 space-y-4 bg-surface-muted/25">
            <h3 className="text-lg font-bold text-foreground">
              {'সকলের জন্য প্রযোজ্য সাধারণ পোশাক বিধি'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GENERAL_DRESS_RULES.map((rule, idx) => (
                <div
                  key={rule}
                  className="p-4 rounded-[var(--radius)] bg-surface border border-border flex items-start gap-3"
                >
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {formatNumber(idx + 1, 'bn')}
                  </span>
                  <span className="text-base text-muted-foreground leading-relaxed">{rule}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {GUIDELINE_SECTIONS[tab].map((section, sectionIdx) => {
            const SectionIcon = section.icon;
            const spanFull = GUIDELINE_SECTIONS[tab].length % 2 === 1 && sectionIdx === GUIDELINE_SECTIONS[tab].length - 1;
            return (
              <Card
                key={section.id}
                className={cn('p-6 space-y-5', spanFull && 'lg:col-span-2')}
              >
                <div className="flex items-start gap-3.5 border-b border-border pb-4">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', section.accentClass)}>
                    <SectionIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-foreground leading-snug">{section.title}</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">{section.subtitle}</p>
                  </div>
                </div>

                <ol className={cn('grid grid-cols-1 gap-3', spanFull && 'md:grid-cols-2')}>
                  {section.points.map((point, idx) => (
                    <li
                      key={point}
                      className="p-4 rounded-[var(--radius)] bg-surface-muted/30 border border-border/70 flex items-start gap-3"
                    >
                      <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {formatNumber(idx + 1, 'bn')}
                      </span>
                      <span className="text-base text-muted-foreground leading-relaxed">
                        {point}
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            );
          })}

          {tab === 'CURRICULUM' && (
            <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-4 p-5 rounded-[var(--radius-lg)] bg-surface-muted/40 border border-border">
              <div>
                <p className="text-base font-bold text-foreground">
                  {'শ্রেণি ও বিষয়ভিত্তিক বিস্তারিত সিলেবাস দেখতে চান?'}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {'এনসিটিবি অনুমোদিত বিষয়বিন্যাস ও পরীক্ষার সিলেবাস আলাদাভাবে দেখুন।'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/academics/curriculum">
                  <Button variant="outline" size="sm">
                    {'কারিকুলাম ও বিভাগ'} <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/academics/syllabus">
                  <Button variant="primary" size="sm">
                    {'পাঠ্যসূচি ও সিলেবাস'} <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Important Notice Callout */}
      <div className="p-4 sm:p-5 rounded-[var(--radius-lg)] border border-warning/30 bg-warning/[0.06] flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-base font-bold text-foreground">{activeNotice.label}</p>
          <p className="text-base text-muted-foreground mt-0.5 leading-relaxed">{activeNotice.text}</p>
        </div>
      </div>

      {/* Optional Official Published Documents from DB (when available) */}
      {publishedDbDocs.length > 0 && (
        <div className="space-y-4 pt-2 border-t border-border">
          <h3 className="text-lg font-bold text-foreground">
            {'প্রাতিষ্ঠানিক সংযুক্ত নির্দেশিকা'}
          </h3>
          <div className="grid grid-cols-1 gap-4">
            {publishedDbDocs.map((doc) => (
              <Card key={doc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-foreground">{doc.title}</h4>
                  {doc.description && (
                    <p className="text-base text-muted-foreground whitespace-pre-line leading-relaxed">
                      {doc.description}
                    </p>
                  )}
                </div>
                {doc.fileUrl && !doc.fileUrl.startsWith('#') && (
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0"
                  >
                    <Button variant="outline" size="sm">
                      <ExternalLink className="w-4 h-4" /> {'ফাইল দেখুন'}
                    </Button>
                  </a>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
