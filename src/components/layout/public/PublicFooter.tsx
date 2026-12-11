'use client';

import Link from 'next/link';
import { ArrowRight, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { publicLayoutIdentity as identity } from '@/src/config/public-layout';
import { RiverWaves } from '@/src/components/home/landing/LandingUI';

export function PublicFooter() {
  const { address: addressBn, phone: contactPhone, email: contactEmail, mottoBn } = identity;
  const hasContact = Boolean(addressBn || contactPhone || contactEmail || identity.officialWebsite);

  return (
    <footer className="site-footer no-print text-white mt-12 sm:mt-16">
      <RiverWaves
        className="h-12 sm:h-16 lg:h-20 -mb-px"
        fills={['rgba(16,42,120,0.18)', 'rgba(14,122,67,0.22)', 'rgba(16,42,120,0.45)', '#0E2469']}
      />
      <div className="relative isolate overflow-hidden bg-gradient-to-b from-[#0E2469] to-[#081642]">
        <div className="lp-dots pointer-events-none absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-32 top-10 -z-10 size-96 rounded-full bg-[radial-gradient(circle,rgba(46,184,114,0.18),transparent_65%)]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 bottom-0 -z-10 size-[28rem] rounded-full bg-[radial-gradient(circle,rgba(0,116,217,0.18),transparent_65%)]" aria-hidden="true" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4 pb-5 md:gap-8 md:pb-10 border-b border-white/15">
            {/* School Identity */}
            <div className="col-span-2 mb-3 space-y-2 md:col-span-1 md:mb-0 md:space-y-1">
              <div className="flex items-center gap-3">
                <img
                  src={identity.logo}
                  alt="বিদ্যালয় মনোগ্রাম"
                  className="w-12 h-12 object-contain bg-white rounded-full p-1 ring-2 ring-[#C4A449]/60 shrink-0"
                />
                <div>
                  <p className="text-sm font-semibold font-bn leading-snug">{identity.nameBn}</p>
                  <p className="text-sm text-white/75">{identity.nameEn}</p>
                </div>
              </div>
              {(mottoBn || identity.eiin || identity.schoolCode) && (
                <div className="grid gap-1 text-sm leading-snug md:gap-[5px] md:leading-tight">
                  {mottoBn && <p className="font-bn text-white/85">{mottoBn}</p>}
                  {(identity.eiin || identity.schoolCode) && (
                    <p className="font-medium tabular-nums text-[#E2C15A]">
                      {[
                        identity.eiin ? `EIIN: ${identity.eiin}` : null,
                        identity.schoolCode ? `স্কুল কোড: ${identity.schoolCode}` : null,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Academic Links */}
            <div className="row-span-2 grid grid-rows-subgrid gap-y-1.5 md:row-span-1 md:block">
              <h3 className="text-base font-semibold text-[#E2C15A] leading-snug md:mb-3 font-bn">একাডেমিক ও পরিচিতি</h3>
              <ul className="space-y-0.5 text-sm leading-snug text-white/85 font-bn [&_a]:block [&_a]:content-center [&_a]:min-h-6 md:space-y-2 md:leading-normal md:[&_a]:inline">
                <li><Link href="/academics/notices" className="hover:text-school-green-light transition-colors"><span className="md:hidden">নোটিশ বোর্ড</span><span className="hidden md:inline">প্রাতিষ্ঠানিক নোটিশ বোর্ড</span></Link></li>
                <li><Link href="/academics/results" className="hover:text-school-green-light transition-colors"><span className="md:hidden">ফলাফল ও মার্কশিট</span><span className="hidden md:inline">অনলাইন ফলাফল ও মার্কশিট</span></Link></li>
                <li><Link href="/academics/class-routine" className="hover:text-school-green-light transition-colors"><span className="md:hidden">ক্লাস রুটিন</span><span className="hidden md:inline">সাপ্তাহিক ক্লাস রুটিন</span></Link></li>
                <li><Link href="/about/teachers" className="hover:text-school-green-light transition-colors"><span className="md:hidden">শিক্ষকমণ্ডলী</span><span className="hidden md:inline">শিক্ষকমণ্ডলী ও প্রোফাইল</span></Link></li>
                <li><Link href="/academics/calendar" className="hover:text-school-green-light transition-colors">একাডেমিক ক্যালেন্ডার</Link></li>
              </ul>
            </div>

            {/* Admission & Portals */}
            <div className="row-span-2 grid grid-rows-subgrid gap-y-1.5 md:row-span-1 md:block">
              <h3 className="text-base font-semibold text-[#E2C15A] leading-snug md:mb-3 font-bn"><span className="md:hidden">ভর্তি ও পোর্টাল</span><span className="hidden md:inline">ভর্তি ও ডিজিটাল পোর্টাল</span></h3>
              <ul className="space-y-0.5 text-sm leading-snug text-white/85 font-bn [&_a]:block [&_a]:content-center [&_a]:min-h-6 md:space-y-2 md:leading-normal md:[&_a]:inline">
                <li><Link href="/admission" className="hover:text-school-green-light transition-colors">ভর্তি নির্দেশিকা</Link></li>
                <li><Link href="/others/fees" className="hover:text-school-green-light transition-colors"><span className="md:hidden">বেতন ও ফি</span><span className="hidden md:inline">বেতন ও ফি কাঠামো</span></Link></li>
                <li><Link href="/login" className="hover:text-school-green-light transition-colors"><span className="md:hidden">পোর্টাল লগইন</span><span className="hidden md:inline">শিক্ষক ও অভিভাবক পোর্টাল লগইন</span></Link></li>
              </ul>
            </div>

            {hasContact && <div className="col-span-2 min-w-0 md:col-span-1">
              <h3 className="text-base font-semibold text-[#E2C15A] leading-snug md:mb-3 font-bn">যোগাযোগ</h3>
              <div className="mt-1.5 space-y-1 text-sm md:mt-0 md:space-y-2.5 text-white/85 leading-relaxed font-bn">
                {addressBn && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#E2C15A] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{addressBn}</span>
                  </p>
                )}
                {contactPhone && (
                  <p className="flex items-center gap-2 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#E2C15A] shrink-0" aria-hidden="true" />
                    <span>ফোন{contactPhone.example && ' (উদাহরণ)'} · {contactPhone.value}</span>
                  </p>
                )}
                {contactEmail && (
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#E2C15A] shrink-0" aria-hidden="true" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">ইমেইল{contactEmail.example && ' (উদাহরণ)'} · {contactEmail.value}</span>
                  </p>
                )}
                <Link href="/contact" className="inline-flex items-center gap-1.5 text-[#E2C15A] hover:underline font-medium">
                  <span>অফিস ফোন, ইমেইল ও ম্যাপ দেখুন</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <a
                  href={identity.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-school-green-light transition-colors"
                >
                  <span>শিক্ষা বোর্ডে বিদ্যালয়ের পোর্টাল</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

              </div>
            </div>}
          </div>

          <div className="pt-4 md:pt-6 flex flex-col md:flex-row items-center justify-between gap-1.5 md:gap-3 text-sm text-white/75">
            <p className="font-bn text-center md:text-left">
              © {new Date().getFullYear()} {identity.nameBn}. সর্বস্বত্ব সংরক্ষিত।
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-1.5">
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
      </div>
    </footer>
  );
}
