'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookMarked,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  HeartHandshake,
  MapPin,
  Mic,
  Music,
  Palette,
  Sparkles,
  Trees,
  Trophy,
  Users,
} from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import {
  useGetPublicStarsQuery,
  useGetPublicWebsiteCoCurricularQuery,
} from '@/src/features/content/api/content.api';
import { InstitutionStarsSliderSection } from '@/src/components/home/HomeShowcaseSliders';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { resolveMediaUrl } from '@/src/lib/media-url';

interface StaticSectionCard {
  title: string;
  subtitle?: string;
  points: string[];
}

interface ActivitySpec {
  titleBn: string;
  titleEn: string;
  kicker: string;
  descriptionBn: string;
  image: string;
  scheduleBn: string;
  venueBn: string;
  coordinatorBn: string;
  isDynamic: boolean;
  categoryTypes: string[];
  highlightsBn: string[];
  staticSections?: StaticSectionCard[];
}

const ACTIVITY_ITEMS: Record<string, ActivitySpec> = {
  sports: {
    titleBn: 'বার্ষিক ক্রীড়া প্রতিযোগিতা',
    titleEn: 'Annual Sports Competition',
    kicker: 'কো-কারিকুলাম · সুস্থ দেহে সুস্থ মন',
    descriptionBn: 'বিদ্যালয়ের প্রশস্ত খেলার মাঠে প্রতি বছর আন্তঃহাউস ও আন্তঃশ্রেণি ক্রীড়া প্রতিযোগিতা, ফুটবল, ক্রিকেট, ভলিবল, ব্যাডমিন্টন ও অ্যাথলেটিক্সের আয়োজন করা হয়।',
    image: SCHOOL_INFO.assets.sportsField,
    scheduleBn: 'বার্ষিক ক্রীড়া সপ্তাহ ও নিয়মিত অনুশীলন',
    venueBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় কেন্দ্রীয় খেলার মাঠ',
    coordinatorBn: 'ক্রীড়া শিক্ষক',
    isDynamic: true,
    categoryTypes: ['SPORTS'],
    highlightsBn: [
      'আন্তঃহাউস বার্ষিক ক্রীড়া প্রতিযোগিতা (দৌড়, দীর্ঘ লাফ, উচ্চ লাফ ও গোলক নিক্ষেপ)',
      'উপজেলা ও জেলা পর্যায়ের গ্রীষ্মকালীন ও শীতকালীন স্কুল ফুটবল-ক্রিকেট টুর্নামেন্টে অংশগ্রহণ',
      'ছাত্র-ছাত্রীদের জন্য পৃথক ইনডোর ও আউটডোর ক্রীড়া ইভেন্ট আয়োজন',
    ],
  },
  debate: {
    titleBn: 'বিতর্ক প্রতিযোগিতা',
    titleEn: 'Debate & Public Speaking Competition',
    kicker: 'কো-কারিকুলাম · যুক্তি, চিন্তা ও বাগ্মিতা',
    descriptionBn: 'যুক্তিবাদী চিন্তা, বাংলা ও ইংরেজি উপস্থিত বক্তৃতা এবং আন্তঃশ্রেণি ও জাতীয় স্কুল বিতর্ক প্রতিযোগিতার মাধ্যমে শিক্ষার্থীদের আত্মবিশ্বাস ও বাগ্মিতা গড়ে তোলা হয়।',
    image: SCHOOL_INFO.assets.debateCulture,
    scheduleBn: 'নিয়মিত বিতর্ক কর্মশালা ও বার্ষিক প্রতিযোগিতা',
    venueBn: 'বিদ্যালয় মিলনায়তন',
    coordinatorBn: 'বাংলা ও ইংরেজি বিভাগীয় শিক্ষকবৃন্দ',
    isDynamic: true,
    categoryTypes: ['DEBATE'],
    highlightsBn: [
      'আন্তঃশ্রেণি সংসদীয় ও সনাতনী বিতর্ক প্রতিযোগিতা',
      'উপজেলা ও জেলা পর্যায়ের জাতীয় স্কুল বিতর্ক প্রতিযোগিতায় অংশগ্রহণ',
      'বাংলা ও ইংরেজি উপস্থিত বক্তৃতা ও যুক্তি উপস্থাপন অনুশীলন',
    ],
  },
  'science-fair': {
    titleBn: 'বিজ্ঞান মেলা',
    titleEn: 'Annual Science Fair',
    kicker: 'কো-কারিকুলাম · অনুসন্ধিৎসু মন ও উদ্ভাবন',
    descriptionBn: 'শিক্ষার্থীদের বিজ্ঞানমনস্কতা, সৃজনশীল গবেষণা এবং বাস্তবভিত্তিক প্রযুক্তি উদ্ভাবনকে উৎসাহিত করতে প্রতি বছর বিদ্যালয় প্রাঙ্গণে বিজ্ঞান মেলার আয়োজন করা হয়।',
    image: SCHOOL_INFO.assets.scienceLab,
    scheduleBn: 'বার্ষিক বিজ্ঞান ও প্রযুক্তি সপ্তাহ',
    venueBn: 'বিজ্ঞান গবেষণাগার ও বিদ্যালয় প্রাঙ্গণ',
    coordinatorBn: 'বিজ্ঞান বিভাগীয় শিক্ষকবৃন্দ',
    isDynamic: true,
    categoryTypes: ['SCIENCE_FAIR'],
    highlightsBn: [
      'শিক্ষার্থীদের তৈরি পরিবেশবান্ধব ও আধুনিক বিজ্ঞান প্রকল্প প্রদর্শনী',
      'উপজেলা ও জেলা বিজ্ঞান মেলা এবং বিজ্ঞান অলিম্পিয়াডে অংশগ্রহণ',
      'পোস্টার প্রেজেন্টেশন, কুইজ ও উদ্ভাবনী ধারণা উপস্থাপন',
    ],
  },
  'cultural-programs': {
    titleBn: 'সাংস্কৃতিক অনুষ্ঠান',
    titleEn: 'Cultural Programs',
    kicker: 'কো-কারিকুলাম · শুদ্ধ সংস্কৃতি ও মননশীলতা',
    descriptionBn: 'সংগীত, আবৃত্তি, নৃত্য, নাটক, চিত্রাঙ্কন ও সাহিত্য চর্চার মাধ্যমে প্রতি বছর শিক্ষার্থীদের সুপ্ত প্রতিভা ও সৃজনশীল মননশীলতা বিকশিত করা হয়।',
    image: SCHOOL_INFO.assets.debateCulture,
    scheduleBn: 'বার্ষিক সাংস্কৃতিক সপ্তাহ ও সাপ্তাহিক চর্চা',
    venueBn: 'বিদ্যালয় মিলনায়তন',
    coordinatorBn: 'সাংস্কৃতিক সমন্বয়ক',
    isDynamic: true,
    categoryTypes: ['CULTURAL'],
    highlightsBn: [
      'বার্ষিক সাংস্কৃতিক প্রতিযোগিতা ও পুরস্কার বিতরণী অনুষ্ঠান',
      'রবীন্দ্র-নজরুল জয়ন্তী, কবিতা আবৃত্তি, দেশাত্মবোধক গান ও নাট্য পরিবেশনা',
      'উপজেলা ও জেলা জাতীয় শিক্ষা সপ্তাহে সাংস্কৃতিক বিভাগে অংশগ্রহণ',
    ],
  },
  'scout-girls-guide': {
    titleBn: 'স্কাউট ও গার্লস গাইড',
    titleEn: 'Bangladesh Scouts & Girl Guides',
    kicker: 'কো-কারিকুলাম · মূলমন্ত্র: সদা প্রস্তুত (Be Prepared)',
    descriptionBn: 'বাংলাদেশ স্কাউটস এবং বাংলাদেশ গার্ল গাইডস অ্যাসোসিয়েশনের নীতিমালা অনুসরণে শিক্ষার্থীদের চরিত্র গঠন, শৃঙ্খলা, আত্মনির্ভরশীলতা ও সমাজসেবার দক্ষতা গড়ে তোলা হয়।',
    image: SCHOOL_INFO.assets.morningAssembly,
    scheduleBn: 'সাপ্তাহিক দলীয় প্যারেড ও প্রশিক্ষণ কার্যক্রম',
    venueBn: 'বিদ্যালয় প্যারেড গ্রাউন্ড ও প্রাঙ্গণ',
    coordinatorBn: 'স্কাউট ইউনিট লিডার ও গার্লস গাইড ক্যাপ্টেন',
    isDynamic: false,
    categoryTypes: [],
    highlightsBn: [
      'দৈনিক সমাবেশ, জাতীয় দিবস ও বার্ষিক ক্রীড়ায় শৃঙ্খলা ও গার্ড অব অনার পরিচালনা',
      'প্রাথমিক চিকিৎসা, দড়ি বাঁধা (উডক্রাফট), ক্যাম্পিং ও দুর্যোগ প্রস্তুতি প্রশিক্ষণ',
      'সমাজসেবা, পরিচ্ছন্নতা, বৃক্ষরোপণ ও সচেতনতামূলক কর্মসূচিতে সক্রিয় অংশগ্রহণ',
    ],
    staticSections: [
      {
        title: '১. সাংগঠনিক কাঠামো ও মূলমন্ত্র',
        subtitle: 'বাংলাদেশ স্কাউটস ও বাংলাদেশ গার্ল গাইডস অ্যাসোসিয়েশন',
        points: [
          'মূলমন্ত্র “সদা প্রস্তুত” (Be Prepared) সামনে রেখে প্রশিক্ষিত শিক্ষক ইউনিট লিডারদের তত্ত্বাবধানে স্কাউট দল ও গার্লস গাইড কোম্পানি পরিচালিত হয়।',
          'মাধ্যমিক পর্যায়ের (১২–১৬ বছর) ছাত্র-ছাত্রীদের নিয়মিত সপ্তাহিক প্যারেড, ড্রিল ও দলীয় শৃঙ্খলা অনুশীলন করানো হয়।',
        ],
      },
      {
        title: '২. প্রশিক্ষণ, ব্যাজ ও ক্যাম্প কার্যক্রম',
        subtitle: 'বাস্তব দক্ষতা ও নেতৃত্ব বিকাশ',
        points: [
          'প্রাথমিক চিকিৎসা (First Aid), জরুরি উদ্ধার কৌশল, দড়ি বাঁধা (Knotting) ও জীবনরক্ষামূলক দক্ষতা অর্জনের ওপর হাতে-কলমে প্রশিক্ষণ দেওয়া হয়।',
          'ব্যবহারিক ও তাত্ত্বিক মূল্যায়নের মাধ্যমে শিক্ষার্থীরা বিভিন্ন পারদর্শিতা ব্যাজ এবং উপজেলা/জেলা ক্যাম্পুরি ও জাম্বুরিতে অংশগ্রহণের সুযোগ পায়।',
        ],
      },
      {
        title: '৩. সমাজসেবা ও প্রাতিষ্ঠানিক দায়িত্ব',
        subtitle: 'মানবিক মূল্যবোধ ও নাগরিক সচেতনতা',
        points: [
          'বিদ্যালয়ের প্রাত্যহিক সমাবেশ, বার্ষিক ক্রীড়া ও জাতীয় দিবসগুলোতে শৃঙ্খলা রক্ষা ও স্বেচ্ছাসেবক হিসেবে দায়িত্ব পালন করা।',
          'বন্যার্ত ও শীতার্তদের সহায়তা, বৃক্ষরোপণ, স্যানিটেশন, বিদ্যুৎ-পানি সাশ্রয় এবং সামাজিক সচেতনতামূলক অভিযানে অংশগ্রহণ করা।',
        ],
      },
    ],
  },
  'tree-plantation': {
    titleBn: 'বৃক্ষরোপণ কর্মসূচি',
    titleEn: 'Tree Plantation Program',
    kicker: 'কো-কারিকুলাম · একটি শিশু, একটি গাছ',
    descriptionBn: 'মাধ্যমিক ও উচ্চ শিক্ষা অধিদপ্তরের (DSHE) জলবায়ু সচেতনতামূলক উদ্যোগ এবং পরিবেশ রক্ষার লক্ষ্যে প্রতি বছর বর্ষা মৌসুমে বিদ্যালয় প্রাঙ্গণ ও আশপাশে বৃক্ষরোপণ কর্মসূচি পালন করা হয়।',
    image: SCHOOL_INFO.assets.campusHero,
    scheduleBn: 'বার্ষিক বর্ষাকালীন বৃক্ষরোপণ ও পরিচর্যা অভিযান',
    venueBn: 'বিদ্যালয় প্রাঙ্গণ ও খেলার মাঠের চারপাশ',
    coordinatorBn: 'পরিবেশ ও বৃক্ষরোপণ কমিটি',
    isDynamic: false,
    categoryTypes: [],
    highlightsBn: [
      '“একটি শিশু, একটি গাছ” ভাবনায় প্রতিটি শিক্ষার্থীকে চারা রোপণ ও পরিচর্যায় সম্পৃক্ত করা',
      'ফলদ, বনজ ও ওষধি — এই তিন শ্রেণির উপযোগী বৃক্ষের চারা রোপণ',
      'শিক্ষক, শিক্ষার্থী ও অভিভাবকদের সম্মিলিত অংশগ্রহণে সবুজ ও পরিবেশবান্ধব ক্যাম্পাস গঠন',
    ],
    staticSections: [
      {
        title: '১. তিন শ্রেণির বৃক্ষরোপণ কাঠামো',
        subtitle: 'সরকারি নির্দেশনা ও পরিবেশ উপযোগী চারা নির্বাচন',
        points: [
          'ফলদ গাছ: আম, জাম, কাঁঠাল, পেয়ারা ও আমলকীসহ মৌসুমি ফলের চারা রোপণ।',
          'বনজ ও ছায়াদানকারী গাছ: মেহগনি, আকাশমণি ও চারাগাছ ক্যাম্পাসের সীমানা ও মাঠের ধারে রোপণ।',
          'ওষধি গাছ: নিম, অর্জুন, তুলসী ও হরীতকীর মতো উপকারী ভেষজ উদ্ভিদ সংরক্ষণ।',
        ],
      },
      {
        title: '২. সচেতনতামূলক কার্যক্রম ও দীর্ঘমেয়াদি পরিচর্যা',
        subtitle: 'জলবায়ু পরিবর্তন মোকাবিলা ও প্রকৃতিপ্রেম',
        points: [
          'শুধু চারা রোপণই নয় — বর্ষা ও শুষ্ক মৌসুমে নিয়মিত পানি দেওয়া, বেড়া দেওয়া ও চারা সুরক্ষার দায়িত্ব শ্রেণিভিত্তিকভাবে বণ্টন করা হয়।',
          'কর্মসূচির পাশাপাশি জলবায়ু সচেতনতামূলক র‍্যালি, ব্যানার-ফেস্টুন প্রদর্শন এবং পরিবেশ বিষয়ক আলোচনা সভার আয়োজন করা হয়।',
        ],
      },
    ],
  },
  'national-days': {
    titleBn: 'জাতীয় দিবস উদযাপন',
    titleEn: 'National Day Celebration',
    kicker: 'কো-কারিকুলাম · মুক্তিযুদ্ধের চেতনা ও দেশপ্রেম',
    descriptionBn: 'মাধ্যমিক ও উচ্চ শিক্ষা অধিদপ্তর (DSHE)-এর পরিপত্র ও রাষ্ট্রীয় নির্দেশনা অনুযায়ী ভাষা আন্দোলন, মহান মুক্তিযুদ্ধ এবং জাতীয় ঐতিহ্য স্মরণে বিদ্যালয়ে সকল জাতীয় দিবস যথাযোগ্য মর্যাদায় পালিত হয়।',
    image: SCHOOL_INFO.assets.morningAssembly,
    scheduleBn: 'রাষ্ট্রীয় ও শিক্ষা মন্ত্রণালয় নির্ধারিত সকল দিবস',
    venueBn: 'বিদ্যালয় শহীদ মিনার প্রাঙ্গণ ও মিলনায়তন',
    coordinatorBn: 'জাতীয় দিবস উদযাপন কমিটি',
    isDynamic: false,
    categoryTypes: [],
    highlightsBn: [
      '২১শে ফেব্রুয়ারি শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবসে প্রভাতফেরি, পতাকা অর্ধনমিতকরণ ও পুষ্পস্তবক অর্পণ',
      '২৬শে মার্চ মহান স্বাধীনতা দিবস ও ১৬ই ডিসেম্বর মহান বিজয় দিবসে পতাকা উত্তোলন, কুচকাওয়াজ ও আলোচনা সভা',
      'মুক্তিযুদ্ধের ইতিহাসভিত্তিক রচনা, চিত্রাঙ্কন, আবৃত্তি ও দেশাত্মবোধক সংগীত প্রতিযোগিতা',
    ],
    staticSections: [
      {
        title: '২১শে ফেব্রুয়ারি — মহান শহিদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস',
        subtitle: '১৯৫২-এর ভাষা শহিদদের প্রতি শ্রদ্ধাঞ্জলি',
        points: [
          'সূর্যোদয়ের সাথে সাথে নিয়ম অনুযায়ী জাতীয় পতাকা অর্ধনমিত রাখা এবং কালো পতাকা উত্তোলন।',
          'শিক্ষক-শিক্ষার্থী ও কর্মচারীদের প্রভাতফেরি সহকারে শহিদ মিনারে পুষ্পস্তবক অর্পণ ও বিশেষ দোয়া/প্রার্থনা।',
          'বাংলা ভাষার মর্যাদা ও ইতিহাস বিষয়ে আলোচনা সভা, সুন্দর হাতের লেখা, কবিতা আবৃত্তি ও চিত্রাঙ্কন প্রতিযোগিতা।',
        ],
      },
      {
        title: '২৬শে মার্চ — মহান স্বাধীনতা ও জাতীয় দিবস',
        subtitle: '১৯৭১-এর স্বাধীনতা ঘোষণা ও বীর শহিদদের স্মরণ',
        points: [
          'সূর্যোদয়ের সাথে সাথে আনুষ্ঠানিকভাবে জাতীয় পতাকা উত্তোলন এবং জাতীয় সংগীত পরিবেশন।',
          'শিক্ষার্থীদের অংশগ্রহণে সমাবেশ, কুচকাওয়াজ (মার্চপাস্ট) ও স্বাধীনতা সংগ্রামের তাৎপর্য শীর্ষক আলোচনা সভা।',
          'মুক্তিযুদ্ধ বিষয়ক রচনা, বিতর্ক, সাংস্কৃতিক প্রতিযোগিতা এবং বীর শহিদদের আত্মার মাগফিরাত কামনায় বিশেষ মোনাজাত।',
        ],
      },
      {
        title: '১৬ই ডিসেম্বর — মহান বিজয় দিবস',
        subtitle: 'গৌরবময় বিজয় অর্জন ও দেশপ্রেমের চেতনা',
        points: [
          'জাতীয় কর্মসূচির সাথে সামঞ্জস্য রেখে সকালে জাতীয় পতাকা উত্তোলন, জাতীয় সংগীত ও শিক্ষার্থীদের সমাবেশ।',
          'কুচকাওয়াজ ও ডিসপ্লে প্রদর্শন, মুক্তিযুদ্ধভিত্তিক প্রামাণ্যচিত্র প্রদর্শন এবং আলোচনা অনুষ্ঠান।',
        ],
      },
      {
        title: 'পহেলা বৈশাখ ও অন্যান্য ঐতিহাসিক দিবস',
        subtitle: 'বাঙালির আবহমান সংস্কৃতি ও ইতিহাস চর্চা',
        points: [
          'বাংলা নববর্ষ উপলক্ষে লোকজ সংস্কৃতি, বর্ষবরণ অনুষ্ঠান, দেয়ালিকা প্রকাশ ও সৃজনশীল প্রতিযোগিতার আয়োজন।',
          'সরকারি ও শিক্ষা বোর্ড ঘোষিত সকল জাতীয় ও ঐতিহাসিক দিবসে শিক্ষক-শিক্ষার্থীদের সক্রিয় অংশগ্রহণ নিশ্চিতকরণ।',
        ],
      },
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

const ACTIVITY_SLUG_ALIASES: Record<string, string> = {
  scout: 'scout-girls-guide',
  'girls-guide': 'scout-girls-guide',
  'debate-speech': 'debate',
};

export function ButphsActivityDetailView({ slug }: { slug: string }) {
  const { data: homeData } = useGetPublicWebsiteHomeQuery();
  const { data: coCurricularData, isLoading: loadingEvents } = useGetPublicWebsiteCoCurricularQuery();
  const normalizedSlug = ACTIVITY_SLUG_ALIASES[slug] || slug;
  const base = ACTIVITY_ITEMS[normalizedSlug] || ACTIVITY_ITEMS.sports;

  const sourceEvents = coCurricularData?.events ?? homeData?.events ?? [];
  const matchingEvents = base.isDynamic
    ? sourceEvents.filter(
        (e) =>
          e.id === slug ||
          base.categoryTypes.includes(e.category?.type ?? '') ||
          (e.category?.name ?? '').toLowerCase() === slug.toLowerCase(),
      )
    : [];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-bn">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/co-curricular" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'কো-কারিকুলাম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{base.titleBn}</span>
      </nav>

      {/* Dynamic View (4 Annual Co-Curricular Pillars): Purely DB-driven Events Only */}
      {base.isDynamic ? (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold text-primary tracking-tight">
                {base.titleBn}
              </h1>
              <p className="text-base text-muted-foreground leading-relaxed">
                {base.descriptionBn}
              </p>
            </div>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold tabular-nums shrink-0 self-start sm:self-end">
              {`${formatNumber(matchingEvents.length, 'bn')}টি প্রকাশিত আয়োজন`}
            </span>
          </div>

          {loadingEvents && matchingEvents.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-72 rounded-2xl bg-surface-muted animate-pulse border border-border" />
              ))}
            </div>
          ) : matchingEvents.length === 0 ? (
            <div className="bg-surface border border-dashed border-border rounded-2xl p-10 text-center space-y-2">
              <p className="text-base sm:text-lg font-bold text-foreground">
                {`বর্তমানে কোনো ${base.titleBn} প্রকাশিত হয়নি`}
              </p>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
                {'বিদ্যালয়ের অ্যাডমিন প্যানেল (নোটিশ ও অনুষ্ঠান -> অনুষ্ঠান ট্যাব) থেকে নতুন আয়োজন যুক্ত ও প্রকাশ করলেই তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matchingEvents.map((ev) => {
                const startText = formatDateLong(ev.startDate, 'bn');
                const hasEnd = Boolean(ev.endDate && ev.endDate.slice(0, 10) !== ev.startDate.slice(0, 10));
                const endText = hasEnd && ev.endDate ? formatDateLong(ev.endDate, 'bn') : '';
                const imgSrc = resolveMediaUrl(ev.image) || base.image;
                return (
                  <div
                    key={ev.id}
                    className="bg-surface border border-border rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-primary/40 transition-colors"
                  >
                    <div>
                      <div className="h-48 bg-surface-muted overflow-hidden relative">
                        <img
                          src={imgSrc}
                          alt={ev.title}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (target.dataset.fallbackApplied) return;
                            target.dataset.fallbackApplied = '1';
                            target.src = base.image;
                          }}
                          className="w-full h-full object-cover"
                        />
                        {ev.category?.name && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-primary text-primary-foreground text-xs font-semibold shadow-xs">
                            {ev.category.name}
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-primary font-semibold tabular-nums">
                          <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{endText ? `${startText} – ${endText}` : startText}</span>
                        </div>
                        <h2 className="text-lg font-bold text-foreground leading-snug">{ev.title}</h2>
                        {ev.venue && (
                          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 shrink-0 text-secondary" aria-hidden="true" />
                            <span>{ev.venue}</span>
                          </p>
                        )}
                        {ev.description && (
                          <p className="text-base text-muted-foreground leading-relaxed line-clamp-3">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="px-5 py-3.5 border-t border-border bg-surface-muted/30 flex items-center justify-end">
                      <Link
                        href={`/events/${ev.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                      >
                        <span>{'বিস্তারিত দেখুন'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Static View (Scouts & Girl Guides, Tree Plantation, National Days) */}
          <div className="bg-surface border border-border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
            <div className="lg:col-span-5 h-64 lg:h-auto bg-surface-muted">
              <img src={base.image} alt={base.titleBn} className="w-full h-full object-cover" />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <h1 className="text-2xl sm:text-3xl font-bold text-primary">{base.titleBn}</h1>
              <p className="text-base text-muted-foreground leading-relaxed">{base.descriptionBn}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm">
                <div className="bg-surface-muted border border-border rounded-xl p-3.5 flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-secondary shrink-0" />
                  <span>{base.scheduleBn}</span>
                </div>
                <div className="bg-surface-muted border border-border rounded-xl p-3.5 flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>{base.venueBn}</span>
                </div>
              </div>
              <ul className="space-y-2.5 pt-1">
                {base.highlightsBn.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 text-base text-foreground/90 leading-relaxed">
                    <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {base.staticSections && base.staticSections.length > 0 && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {base.staticSections.map((sec, sIdx) => {
                const spanFull =
                  base.staticSections!.length % 2 === 1 && sIdx === base.staticSections!.length - 1;
                return (
                  <div
                    key={sec.title}
                    className={`bg-surface border border-border rounded-2xl p-6 space-y-4 shadow-xs ${
                      spanFull ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div className="border-b border-border pb-3">
                      <h2 className="text-lg sm:text-xl font-bold text-foreground leading-snug">
                        {sec.title}
                      </h2>
                      {sec.subtitle && (
                        <p className="text-sm text-muted-foreground mt-0.5">{sec.subtitle}</p>
                      )}
                    </div>
                    <ol className={`grid grid-cols-1 gap-3 ${spanFull ? 'md:grid-cols-2' : ''}`}>
                      {sec.points.map((pt, pIdx) => (
                        <li
                          key={pt}
                          className="p-3.5 rounded-xl bg-surface-muted/40 border border-border/70 flex items-start gap-3"
                        >
                          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {formatNumber(pIdx + 1, 'bn')}
                          </span>
                          <span className="text-base text-muted-foreground leading-relaxed">{pt}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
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
  const { data: stars, isLoading, isError, refetch } = useGetPublicStarsQuery(undefined, { refetchOnMountOrArgChange: true });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 font-bn">
      <h1 className="text-2xl font-bold text-primary mb-4">কৃতি শিক্ষার্থী ও অ্যালামনাই</h1>
      {isLoading && <p role="status">তথ্য লোড হচ্ছে…</p>}
      {isError && <button type="button" onClick={() => refetch()}>আবার চেষ্টা করুন</button>}
      {!isLoading && !isError && (stars?.length
        ? <InstitutionStarsSliderSection stars={stars} directory />
        : <p>প্রকাশিত তথ্য নেই।</p>)}
    </div>
  );
}
