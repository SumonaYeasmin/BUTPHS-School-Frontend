'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, ClipboardCheck, LayoutDashboard, RotateCcw, ScanLine, Smartphone } from 'lucide-react';
import { toBanglaDigits } from '@/src/utils/butphs-notice-utils';

const steps = [
  {
    label: 'RFID কার্ড স্ক্যান',
    icon: ScanLine,
    result: 'কার্ড শনাক্ত হয়েছে',
    description: 'বিদ্যালয়ের গেটে শিক্ষার্থীর স্মার্ট কার্ড স্ক্যান করলে সিস্টেম কার্ডটি শনাক্ত করে।',
    record: [['কার্ড', 'নমুনা শিক্ষার্থী'], ['স্ক্যানের ধরন', 'প্রবেশ']],
  },
  {
    label: 'হাজিরা নথিভুক্ত',
    icon: ClipboardCheck,
    result: 'উপস্থিতি সংরক্ষিত হয়েছে',
    description: 'যাচাই করা স্ক্যান থেকে উপস্থিতির তথ্য ও প্রবেশের সময় নথিভুক্ত হয়।',
    record: [['উপস্থিতির অবস্থা', 'উপস্থিত'], ['প্রবেশের সময়', 'সকাল ৯:০০']],
  },
  {
    label: 'অভিভাবকের SMS',
    icon: Smartphone,
    result: 'অভিভাবকের জন্য নমুনা SMS',
    description: 'নথিভুক্ত উপস্থিতির তথ্য নিবন্ধিত অভিভাবকের নম্বরে কীভাবে দেখা যায়, তার একটি উদাহরণ।',
    record: [['SMS', 'নমুনা শিক্ষার্থী সকাল ৯:০০-এ বিদ্যালয়ে প্রবেশ করেছে।']],
  },
  {
    label: 'পোর্টালে উপস্থিতি',
    icon: LayoutDashboard,
    result: 'পোর্টালে হাজিরা দেখা যাচ্ছে',
    description: 'অনুমোদিত অভিভাবক ও শিক্ষক পোর্টালে উপস্থিতির রেকর্ড দেখতে পারেন।',
    record: [['শিক্ষার্থী', 'নমুনা শিক্ষার্থী'], ['আজকের হাজিরা', 'উপস্থিত'], ['প্রবেশের সময়', 'সকাল ৯:০০']],
  },
] as const;

const actionClass = 'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export function DigitalAttendanceDemo() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const step = activeIndex === null ? null : steps[activeIndex];
  const Icon = step?.icon ?? ScanLine;
  const finalStep = activeIndex === steps.length - 1;

  return (
    <section aria-labelledby="attendance-demo-title" className="grid gap-5 rounded-3xl border border-border bg-surface p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:p-8">
      <div className="space-y-4">
        <div>
          <h2 id="attendance-demo-title" className="text-xl font-bold text-primary">হাজিরার ডেমো</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">নমুনা তথ্য দিয়ে চারটি ধাপ দেখুন।</p>
        </div>
        <ol className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {steps.map(({ label }, index) => (
            <li key={label}>
              <button
                type="button"
                aria-current={index === activeIndex ? 'step' : undefined}
                aria-controls="attendance-demo-result"
                onClick={() => setActiveIndex(index)}
                className="flex size-full min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-2.5 py-2 text-left text-sm font-semibold text-foreground hover:bg-tint-blue focus-visible:outline-2 focus-visible:outline-ring aria-[current=step]:border-primary/30 aria-[current=step]:bg-tint-blue aria-[current=step]:text-primary sm:px-3"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-muted text-xs text-primary">{toBanglaDigits(index + 1)}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-5 rounded-2xl bg-tint-blue p-4 sm:p-6">
        <div id="attendance-demo-result" aria-live="polite" aria-atomic="true" className="space-y-4">
          <span className="grid size-11 place-items-center rounded-xl bg-surface text-primary"><Icon className="size-5" aria-hidden="true" /></span>
          <div className="space-y-1.5">
            {activeIndex !== null && <p className="text-xs font-semibold text-primary">ধাপ {toBanglaDigits(activeIndex + 1)} / {toBanglaDigits(steps.length)}</p>}
            <h3 className="text-lg font-bold text-primary sm:text-xl">{step?.result ?? 'কার্ড স্ক্যান দিয়ে শুরু করুন'}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {step?.description ?? 'স্ক্যান থেকে SMS ও পোর্টাল পর্যন্ত হাজিরার তথ্য কীভাবে পৌঁছায়, তা ধাপে ধাপে দেখুন।'}
            </p>
          </div>
          {step && (
            <dl className="divide-y divide-border rounded-xl border border-border bg-surface px-3 sm:px-4">
              {step.record.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[8rem_1fr] sm:gap-3">
                  <dt className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</dt>
                  <dd className="text-sm font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeIndex !== null && activeIndex > 0 && (
            <button type="button" onClick={() => setActiveIndex(activeIndex - 1)} className={actionClass + ' cursor-pointer border border-primary/20 bg-surface text-primary hover:border-primary'}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              আগের ধাপ
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveIndex(finalStep ? null : (activeIndex ?? -1) + 1)}
            className={actionClass + ' cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90'}
          >
            {finalStep ? 'আবার শুরু করুন' : step ? 'পরের ধাপ' : 'কার্ড স্ক্যান করুন'}
            {finalStep ? <RotateCcw className="size-4" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  );
}
