import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DigitalAttendanceDemo } from '@/src/features/about/components/DigitalAttendanceDemo';
import { sectionActionClass } from '@/src/components/home/landing/LandingUI';

export const metadata: Metadata = {
  title: 'ডিজিটাল হাজিরা',
  description: 'RFID কার্ড স্ক্যান, উপস্থিতি রেকর্ড, অভিভাবকের SMS ও পোর্টালের ধাপগুলো দেখুন।',
};

export default function DigitalAttendancePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:space-y-8 sm:px-6 sm:py-14 lg:px-8">
      <Link href="/#why-study-butphs" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        হোমপেজ
      </Link>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold leading-snug text-primary sm:text-3xl">ডিজিটাল হাজিরা কীভাবে কাজ করে</h1>
          <p className="max-w-xl leading-relaxed text-muted-foreground">
            বিদ্যালয়ে RFID কার্ড স্ক্যান থেকে অভিভাবকের SMS ও পোর্টালে উপস্থিতির রেকর্ড পর্যন্ত পুরো প্রক্রিয়াটি দেখুন।
          </p>
        </div>
        <Link href="/login" className={sectionActionClass}>
          অভিভাবক ও শিক্ষক পোর্টাল <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </header>
      <DigitalAttendanceDemo />
    </div>
  );
}
