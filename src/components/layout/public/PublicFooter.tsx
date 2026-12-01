'use client';

import Link from 'next/link';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { useGetPublicWebsiteLayoutQuery } from '@/src/store/api';

export function PublicFooter() {
  const { data: layout } = useGetPublicWebsiteLayoutQuery();
  const profile = layout?.schoolProfile;
  const contactInfo = layout?.contactInfo;

  const isButphsProfile = profile?.eiin === SCHOOL_INFO.eiin;
  const mottoBn = (isButphsProfile && profile?.motto) || SCHOOL_INFO.mottoBn;
  const addressBn = (isButphsProfile && (contactInfo?.address || profile?.address)) || SCHOOL_INFO.addressBn;
  const contactPhone = (isButphsProfile && (contactInfo?.phone || profile?.phone)) || SCHOOL_INFO.contactPlaceholders.officePhone;
  const contactEmail = (isButphsProfile && (contactInfo?.email || profile?.email)) || SCHOOL_INFO.contactPlaceholders.email;

  return (
    <footer className="site-footer no-print bg-gradient-to-b from-[#0E2469] to-[#081642] text-white mt-16 border-t-4 border-[#C4A449]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/15">
          {/* School Identity */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={SCHOOL_INFO.assets.logo}
                alt="বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় মনোগ্রাম"
                className="w-12 h-12 object-contain bg-white rounded-lg p-1 ring-1 ring-[#C4A449]/60 shrink-0"
              />
              <div>
                <p className="text-sm font-semibold font-bn leading-snug">{(isButphsProfile && profile?.name) || SCHOOL_INFO.nameBn}</p>
                <p className="text-xs text-white/75">{(isButphsProfile && profile?.nameEn) || SCHOOL_INFO.nameEn}</p>
              </div>
            </div>
            <p className="text-xs text-white/85 leading-relaxed font-bn">
              {mottoBn} · স্থাপিতঃ {SCHOOL_INFO.establishedBn}
            </p>
            <p className="text-xs text-[#E2C15A] font-medium tabular-nums">
              EIIN: {(isButphsProfile && profile?.eiin) || SCHOOL_INFO.eiin} · স্কুল কোড: {(isButphsProfile && profile?.schoolCode) || SCHOOL_INFO.schoolCode}
            </p>
          </div>

          {/* Academic Links */}
          <div>
            <h3 className="text-sm font-semibold text-[#E2C15A] mb-3 font-bn">একাডেমিক ও পরিচিতি</h3>
            <ul className="space-y-2 text-xs text-white/85 font-bn">
              <li><Link href="/academics/notices" className="hover:text-[#38A3FF] transition-colors">প্রাতিষ্ঠানিক নোটিশ বোর্ড</Link></li>
              <li><Link href="/academics/results" className="hover:text-[#38A3FF] transition-colors">অনলাইন ফলাফল ও মার্কশিট</Link></li>
              <li><Link href="/academics/class-routine" className="hover:text-[#38A3FF] transition-colors">সাপ্তাহিক ক্লাস রুটিন</Link></li>
              <li><Link href="/about/teachers" className="hover:text-[#38A3FF] transition-colors">শিক্ষকমণ্ডলী ও প্রোফাইল</Link></li>
              <li><Link href="/academics/calendar" className="hover:text-[#38A3FF] transition-colors">একাডেমিক ক্যালেন্ডার</Link></li>
            </ul>
          </div>

          {/* Admission & Portals */}
          <div>
            <h3 className="text-sm font-semibold text-[#E2C15A] mb-3 font-bn">ভর্তি ও ডিজিটাল পোর্টাল</h3>
            <ul className="space-y-2 text-xs text-white/85 font-bn">
              <li><Link href="/others/online-admission" className="hover:text-[#38A3FF] transition-colors">অনলাইন ভর্তি আবেদন ২০২৭</Link></li>
              <li><Link href="/others/fees" className="hover:text-[#38A3FF] transition-colors">বেতন ও ফি কাঠামো</Link></li>
              <li><Link href="/sys-gate-113585" className="hover:text-[#38A3FF] transition-colors">প্রশাসনিক (অ্যাডমিন) গেটওয়ে</Link></li>
              <li><Link href="/teacher-login" className="hover:text-[#38A3FF] transition-colors">শিক্ষক পোর্টাল লগইন</Link></li>
              <li><Link href="/accountant-login" className="hover:text-[#38A3FF] transition-colors">হিসাবরক্ষক পোর্টাল লগইন</Link></li>
              <li><Link href="/parent-login" className="hover:text-[#38A3FF] transition-colors">অভিভাবক পোর্টাল লগইন</Link></li>
            </ul>
          </div>

          {/* Address & Office Hours */}
          <div>
            <h3 className="text-sm font-semibold text-[#E2C15A] mb-3 font-bn">যোগাযোগ ও অফিস সময়</h3>
            <div className="space-y-2.5 text-xs text-white/85 leading-relaxed font-bn">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E2C15A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{addressBn}</span>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-[#E2C15A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{SCHOOL_INFO.officeHoursBn}</span>
              </p>
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#E2C15A] shrink-0" aria-hidden="true" />
                <span>{contactPhone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#E2C15A] shrink-0" aria-hidden="true" />
                <span>{contactEmail}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/75">
          <p className="font-bn text-center md:text-left">
            © {new Date().getFullYear()} {SCHOOL_INFO.nameBn} ({SCHOOL_INFO.nameEn}). সর্বস্বত্ব সংরক্ষিত।
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-1.5">
            <span className="tabular-nums text-white/70">
              EIIN: {SCHOOL_INFO.eiin} · স্কুল কোড: {SCHOOL_INFO.schoolCode}
            </span>
            <span className="text-white/30 hidden sm:inline" aria-hidden="true">|</span>
            <p className="font-bn text-white/80">
              ডিজাইন ও উন্নয়নে:{' '}
              <a
                href="https://www.qyltavex.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#E2C15A] hover:text-white underline-offset-4 hover:underline transition-colors font-sans"
              >
                Qyltavex Solutions Bd
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
