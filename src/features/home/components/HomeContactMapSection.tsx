'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, HelpCircle, Mail, MapPin, Phone } from 'lucide-react';
import type { ContactInformation } from '@/src/types/entities';
import { SchoolCampusMap } from '@/src/components/shared/SchoolCampusMap';
import { Reveal } from '@/src/components/home/landing/LandingUI';

interface HomeContactMapSectionProps {
  schoolName: string;
  contactInfo: ContactInformation;
}

export function HomeContactMapSection({
  schoolName,
  contactInfo,
}: HomeContactMapSectionProps) {
  return (
    <Reveal as="section" ariaLabelledby="home-contact-title">
      <div className="lp-glass grid grid-cols-1 overflow-hidden rounded-[2rem] lg:grid-cols-12">
        {/* Left 5 Columns — Campus Office & Visitor Guidance */}
        <div className="flex flex-col justify-between gap-7 p-6 sm:p-8 lg:col-span-5 lg:p-10">
          <div className="space-y-6">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-secondary/20 bg-secondary/[0.08] px-3 py-1 text-xs font-semibold text-secondary sm:text-sm">
                <span className="size-1.5 rounded-full bg-secondary" aria-hidden="true" />
                {'ক্যাম্পাস পরিদর্শন ও অফিস সহায়তা'}
              </span>
              <h2 id="home-contact-title" className="text-2xl font-bold leading-snug tracking-tight text-primary text-balance sm:text-3xl">
                {'যোগাযোগ ও বিদ্যালয় অবস্থান'}
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                {'ভর্তি, পরীক্ষার ফলাফল, সনদপত্র বা যেকোনো একাডেমিক প্রয়োজনে সরাসরি বিদ্যালয় অফিসে যোগাযোগ করুন।'}
              </p>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-surface/60 p-3.5">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#1B3FA0] text-white shadow-sm" aria-hidden="true">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="font-semibold text-foreground">{'বিদ্যালয়ের ঠিকানা'}</dt>
                  <dd className="mt-0.5 leading-relaxed text-muted-foreground">{contactInfo.address}</dd>
                </div>
              </div>

              {contactInfo.phone && (
                <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-surface/60 p-3.5">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-school-green to-school-green-light text-white shadow-sm" aria-hidden="true">
                    <Phone className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="font-semibold text-foreground">{'ফোন'}</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`tel:${contactInfo.phone.replace(/\s+/g, '')}`}
                        className="font-medium text-muted-foreground tabular-nums transition-colors hover:text-secondary"
                      >
                        {contactInfo.phone}
                      </a>
                    </dd>
                  </div>
                </div>
              )}

              {contactInfo.email && (
                <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-surface/60 p-3.5">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-info to-primary text-white shadow-sm" aria-hidden="true">
                    <Mail className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="font-semibold text-foreground">{'ইমেইল'}</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`mailto:${contactInfo.email}`}
                        className="break-all font-medium text-muted-foreground transition-colors hover:text-secondary"
                      >
                        {contactInfo.email}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_12px_28px_-12px_rgba(16,42,120,0.75)] transition-colors hover:bg-primary/90"
            >
              <span>{'যোগাযোগের তথ্য দেখুন'}</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link
              href="/faq"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-primary/15 bg-surface/70 px-5 text-sm font-semibold text-primary transition-colors hover:border-secondary/40 hover:bg-secondary/10 hover:text-secondary"
            >
              <HelpCircle className="size-4" aria-hidden="true" />
              <span>{'সাধারণ জিজ্ঞাসা (FAQ)'}</span>
            </Link>
          </div>
        </div>

        {/* Right 7 Columns — Interactive Google Maps */}
        <div className="min-h-[320px] p-3 pt-0 sm:min-h-[360px] lg:col-span-7 lg:p-3 lg:pl-0">
          <div className="h-full overflow-hidden rounded-[1.5rem] ring-1 ring-border/70">
            <SchoolCampusMap
              schoolName={schoolName}
              address={contactInfo.address}
              phone={contactInfo.phone}
              fallbackMapUrl={contactInfo.mapUrl}
              heightClassName="h-[320px] sm:h-[360px] lg:h-full lg:min-h-[440px]"
              className="rounded-none border-0"
            />
          </div>
        </div>
      </div>
    </Reveal>
  );
}
