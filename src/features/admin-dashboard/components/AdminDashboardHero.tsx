'use client';

import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

interface AdminDashboardHeroProps {
  activeYearName?: string;
  schoolName?: string;
  eiin?: string;
}

export function AdminDashboardHero({
  activeYearName,
  schoolName,
  eiin,
}: AdminDashboardHeroProps) {
  const isButphsProfile = eiin === '113585';
  const displaySchoolName = isButphsProfile && schoolName ? schoolName : 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়';
  const displayEiin = isButphsProfile && eiin ? eiin : '113585';

  return (
    <div className="relative mb-4! rounded-3xl px-5 py-5 sm:px-6 sm:py-6 bg-gradient-to-r from-[#102A78] via-[#0B1E59] to-[#081642] text-white overflow-hidden shadow-lg border border-[#C4A449]/35">
      {/* Background decorative concentric watermark rings */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-[48%] -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-gradient-to-tr from-school-green/30 via-white/[0.04] to-transparent blur-2xl" />
        <div className="absolute top-[-20px] left-[52%] w-48 h-48 rounded-full border border-[#C4A449]/[0.2] bg-white/[0.02]" />
        <div className="absolute bottom-[-30px] left-[42%] w-56 h-56 rounded-full border border-white/[0.06] bg-white/[0.02]" />

        <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-20 overflow-hidden">
          <svg
            className="absolute right-[-80px] top-[-80px] w-[500px] h-[500px]"
            viewBox="0 0 500 500"
            fill="none"
          >
            <circle cx="250" cy="250" r="230" stroke="white" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="250" cy="250" r="170" stroke="#C4A449" strokeWidth="1.5" />
            <circle cx="250" cy="250" r="110" stroke="white" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

      <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold">প্রশাসনিক ও একাডেমিক সারসংক্ষেপ</h2>
          <p className="text-sm text-white/85">
            {displaySchoolName} · EIIN: {displayEiin} · শিক্ষাবর্ষ: {activeYearName ?? '—'}
          </p>
        </div>
        <Link
          href="/admin/students/create"
          className="inline-flex shrink-0 self-start items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-[#102A78] hover:bg-[#F5F7FC] md:self-center"
        >
          <Plus aria-hidden="true" className="size-4" />
          নতুন শিক্ষার্থী ভর্তি
        </Link>
      </div>
    </div>
  );
}
