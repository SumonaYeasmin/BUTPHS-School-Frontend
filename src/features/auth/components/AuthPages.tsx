'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  adminLoginSchema,
  loginSchema,
  portalInitiateSchema,
  portalSetupPasswordSchema,
  type AdminLoginFormValues,
  type LoginFormValues,
  type PortalInitiateFormValues,
  type PortalSetupPasswordFormValues,
} from '../schemas';
import { useAppDispatch } from '@/src/store/hooks';
import { setCredentials } from '@/src/store/slices/authSlice';
import {
  useAdminLoginMutation,
  useLoginUserMutation,
  usePortalInitiateMutation,
  usePortalSetupPasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  type LoginResponseData,
} from '../api/auth.api';
import { SCHOOL_LOGO_SRC, SchoolEmblem } from '@/src/components/shared/Feedback';
import { Button, Card, FormField, Input } from '@/src/components/ui/primitives';

type AuthShellProps = {
  eyebrow: string;
  tagline: string;
  features: { icon: React.ComponentType<{ className?: string }>; text: string }[];
  stats: { value: string; label: string }[];
  rightNote: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

function AuthShell({
  eyebrow,
  tagline,
  features,
  stats,
  rightNote,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F7FB]">
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-5 relative overflow-hidden bg-[#081642] text-white">
        <img
          src="/images/bhs_new_campus_facade_1795245345055.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#102A78]/95 via-[#0B1E59]/90 to-[#050E2E]/98"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
            backgroundSize: '26px 26px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-[#C4A449]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -bottom-28 w-96 h-96 rounded-full border border-[#C4A449]/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -bottom-14 w-64 h-64 rounded-full border border-[#C4A449]/20"
        />

        <div className="relative z-10 flex flex-col justify-between w-full p-10 xl:p-14">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-[#E2C15A] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{'পাবলিক ওয়েবসাইটে ফিরুন'}</span>
            </Link>
            <span className="inline-flex items-center rounded-full border border-[#C4A449]/40 bg-[#C4A449]/10 px-3 py-1 text-xs font-semibold text-[#E2C15A] tabular-nums whitespace-nowrap">
              {'EIIN: ১১৩৫৮৫ · স্থাপিত ১৮৯৮'}
            </span>
          </div>

          <div className="space-y-8 my-auto py-10">
            <div className="inline-flex p-1.5 rounded-full bg-white shadow-2xl ring-4 ring-[#C4A449]/40">
              <SchoolEmblem size={84} className="ring-0" />
            </div>

            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E2C15A]">
                <span className="h-px w-8 bg-[#C4A449]" />
                {eyebrow}
              </span>
              <h1 className="text-3xl xl:text-[2.6rem] font-bold leading-[1.2] tracking-tight text-white">
                {'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
              </h1>
              <p className="text-base font-medium text-white/70 italic">{tagline}</p>
            </div>

            <ul className="space-y-3 max-w-md">
              {features.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] backdrop-blur-md px-4 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C4A449]/15 text-[#E2C15A] ring-1 ring-[#C4A449]/30">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-medium text-white/90">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4 tabular-nums">
            {stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? 'border-l border-white/15 pl-4' : ''}>
                <p className={`text-lg font-bold ${i === 0 ? 'text-[#E2C15A]' : 'text-white'}`}>
                  {s.value}
                </p>
                <p className="text-xs text-white/65 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="relative lg:col-span-6 xl:col-span-7 flex flex-col min-h-screen overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 w-[460px] h-[460px] rounded-full bg-[#102A78]/[0.06] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-32 w-[380px] h-[380px] rounded-full bg-[#C4A449]/[0.10] blur-3xl"
        />

        <div className="relative flex items-center justify-between gap-4 px-6 sm:px-10 py-5">
          <Link
            href="/"
            className="lg:hidden inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{'মূল ওয়েবসাইট'}</span>
          </Link>
          <p className="hidden lg:block text-sm text-muted-foreground tabular-nums">{rightNote}</p>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Lock className="w-3.5 h-3.5 text-[#9E7C1E]" />
            {'সুরক্ষিত সংযোগ'}
          </span>
        </div>

        <div className="relative flex-1 flex items-center justify-center px-6 sm:px-10 pb-10 pt-2">
          <div className="w-full max-w-[460px] space-y-6">
            <div className="flex items-center gap-3.5 lg:hidden pb-3 border-b border-border">
              <SchoolEmblem size={48} />
              <div>
                <p className="font-bold text-foreground text-base leading-snug">
                  {'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {'স্থাপিত ১৮৯৮ · EIIN: ১১৩৫৮৫'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl sm:text-[2rem] font-bold tracking-tight text-[#0B1E59]">
                {title}
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">{subtitle}</p>
            </div>

            <div className="rounded-2xl bg-white shadow-[0_20px_50px_-20px_rgba(16,42,120,0.35)] ring-1 ring-[#102A78]/10 p-6 sm:p-8">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [step, setStep] = useState<'IDENTIFY' | 'ENTER_PASSWORD' | 'SET_PASSWORD'>('IDENTIFY');
  const [verifiedIdentifier, setVerifiedIdentifier] = useState('');
  const [accountName, setAccountName] = useState('');
  const [maskedTarget, setMaskedTarget] = useState<string | null>(null);
  const [otpChannel, setOtpChannel] = useState<'email' | 'phone'>('phone');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const identifyForm = useForm<PortalInitiateFormValues>({
    resolver: zodResolver(portalInitiateSchema),
    defaultValues: { identifier: '' },
  });

  const setupForm = useForm<PortalSetupPasswordFormValues>({
    resolver: zodResolver(portalSetupPasswordSchema),
    defaultValues: { otp: '', password: '', confirmPassword: '' },
  });

  const [portalInitiateApi, { isLoading: isInitiating }] = usePortalInitiateMutation();
  const [portalSetupPasswordApi, { isLoading: isSettingPassword }] = usePortalSetupPasswordMutation();
  const [loginApi, { isLoading: isLoggingIn }] = useLoginUserMutation();

  const completePortalSession = (res: LoginResponseData) => {
    const roles = res.user?.roles || [];
    if (roles.includes('ADMIN') || roles.includes('SUPER_ADMIN')) {
      toast.error('এই পোর্টাল দিয়ে অ্যাডমিন প্রবেশ অনুমোদিত নয়।');
      return;
    }

    const role = (['TEACHER', 'ACCOUNTANT', 'PARENT'] as const).find((candidate) =>
      roles.includes(candidate)
    );
    if (!role) {
      toast.error('এই অ্যাকাউন্টের কোনো পোর্টাল অ্যাক্সেস নেই।');
      return;
    }

    dispatch(
      setCredentials({
        accessToken: res.accessToken,
        user: {
          id: res.user.id,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: role as any,
        },
        role: role as any,
        permissions: res.user.permissions ?? [],
      })
    );

    toast.success('লগইন সফল হয়েছে।');

    let redirectUrl = '/teacher/dashboard';
    if (role === 'PARENT') redirectUrl = '/parent/dashboard';
    else if (role === 'ACCOUNTANT') redirectUrl = '/accountant/dashboard';

    router.push(redirectUrl);
  };

  const handleInitiateSubmit = async (values: PortalInitiateFormValues) => {
    try {
      const res = await portalInitiateApi({ identifier: values.identifier.trim() }).unwrap();
      const ch = res.channel ?? (values.identifier.includes('@') ? 'email' : 'phone');
      setOtpChannel(ch);
      setVerifiedIdentifier(res.identifier);
      setAccountName(res.name);
      setMaskedTarget(
        ch === 'email'
          ? (res.maskedEmail || res.maskedPhone || null)
          : (res.maskedPhone || res.maskedEmail || null),
      );

      if (res.nextStep === 'SET_PASSWORD') {
        setupForm.reset({ otp: '', password: '', confirmPassword: '' });
        setStep('SET_PASSWORD');
        toast.info(
          ch === 'email'
            ? 'প্রথমবার লগইনের জন্য আপনার ইমেইলে একটি ওটিপি পাঠানো হয়েছে। পাসওয়ার্ড সেট করুন।'
            : 'প্রথমবার লগইনের জন্য কনসোলে (এসএমএস লগে) একটি ওটিপি পাঠানো হয়েছে। পাসওয়ার্ড সেট করুন।'
        );
      } else {
        setPasswordInput('');
        setStep('ENTER_PASSWORD');
      }
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'অ্যাকাউন্ট যাচাই করা যায়নি। সঠিক ইমেইল বা মোবাইল নম্বর দিন।'
      );
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.length < 6) {
      toast.error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    try {
      const res = await loginApi({
        email: verifiedIdentifier,
        password: passwordInput,
      }).unwrap();
      completePortalSession(res);
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'লগইন ব্যর্থ হয়েছে। সঠিক পাসওয়ার্ড দিন।'
      );
    }
  };

  const handleSetupPasswordSubmit = async (values: PortalSetupPasswordFormValues) => {
    try {
      const res = await portalSetupPasswordApi({
        identifier: verifiedIdentifier,
        otp: values.otp.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      }).unwrap();
      completePortalSession(res);
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'পাসওয়ার্ড সেট করা যায়নি। ওটিপি ও তথ্য যাচাই করুন।'
      );
    }
  };

  const resetToIdentify = () => {
    setStep('IDENTIFY');
    setPasswordInput('');
    setupForm.reset();
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F7FB]">
      {/* Left brand panel */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-5 relative overflow-hidden bg-[#081642] text-white">
        <img
          src="/images/bhs_new_campus_facade_1795245345055.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#102A78]/95 via-[#0B1E59]/90 to-[#050E2E]/98"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
            backgroundSize: '26px 26px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-[#C4A449]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -bottom-28 w-96 h-96 rounded-full border border-[#C4A449]/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -bottom-14 w-64 h-64 rounded-full border border-[#C4A449]/20"
        />

        <div className="relative z-10 flex flex-col justify-between w-full p-10 xl:p-14">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-[#E2C15A] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{'পাবলিক ওয়েবসাইটে ফিরুন'}</span>
            </Link>
            <span className="inline-flex items-center rounded-full border border-[#C4A449]/40 bg-[#C4A449]/10 px-3 py-1 text-xs font-semibold text-[#E2C15A] tabular-nums whitespace-nowrap">
              {'EIIN: ১১৩৫৮৫ · স্থাপিত ১৮৯৮'}
            </span>
          </div>

          <div className="space-y-8 my-auto py-10">
            <div className="inline-flex p-1.5 rounded-full bg-white shadow-2xl ring-4 ring-[#C4A449]/40">
              <SchoolEmblem size={84} className="ring-0" />
            </div>

            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E2C15A]">
                <span className="h-px w-8 bg-[#C4A449]" />
                {'ডিজিটাল ক্যাম্পাস পোর্টাল'}
              </span>
              <h1 className="text-3xl xl:text-[2.6rem] font-bold leading-[1.2] tracking-tight text-white">
                {'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
              </h1>
              <p className="text-base font-medium text-white/70 italic">
                {'“শিক্ষাই আলো, জ্ঞানই শক্তি”'}
              </p>
            </div>

            <ul className="space-y-3 max-w-md">
              {[
                { icon: ShieldCheck, text: 'এনক্রিপ্টেড ও নিরাপদ অ্যাক্সেস' },
                { icon: BookOpen, text: 'হাজিরা, পরীক্ষা ও ফলাফল এক জায়গায়' },
                { icon: Users, text: 'শিক্ষক ও অভিভাবকদের জন্য সমন্বিত প্ল্যাটফর্ম' },
              ].map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] backdrop-blur-md px-4 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C4A449]/15 text-[#E2C15A] ring-1 ring-[#C4A449]/30">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-medium text-white/90">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4 tabular-nums">
            <div>
              <p className="text-lg font-bold text-[#E2C15A]">{'১২৮+ বছর'}</p>
              <p className="text-xs text-white/65 mt-0.5">{'শিক্ষার ঐতিহ্য'}</p>
            </div>
            <div className="border-l border-white/15 pl-4">
              <p className="text-lg font-bold text-white">{'৬ষ্ঠ – ১০ম'}</p>
              <p className="text-xs text-white/65 mt-0.5">{'বিজ্ঞান · মানবিক · ব্যবসায়'}</p>
            </div>
            <div className="border-l border-white/15 pl-4">
              <p className="text-lg font-bold text-white">{'উপসী'}</p>
              <p className="text-xs text-white/65 mt-0.5">{'নড়িয়া, শরীয়তপুর'}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right sign-in workspace */}
      <main className="relative lg:col-span-6 xl:col-span-7 flex flex-col min-h-screen overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 w-[460px] h-[460px] rounded-full bg-[#102A78]/[0.06] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-32 w-[380px] h-[380px] rounded-full bg-[#C4A449]/[0.10] blur-3xl"
        />

        <div className="relative flex items-center justify-between gap-4 px-6 sm:px-10 py-5">
          <Link
            href="/"
            className="lg:hidden inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{'মূল ওয়েবসাইট'}</span>
          </Link>
          <p className="hidden lg:block text-sm text-muted-foreground tabular-nums">
            {'শিক্ষাবর্ষ ২০২৬ · সমন্বিত পোর্টাল অ্যাক্সেস'}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Lock className="w-3.5 h-3.5 text-[#9E7C1E]" />
            {'সুরক্ষিত সংযোগ'}
          </span>
        </div>

        <div className="relative flex-1 flex items-center justify-center px-6 sm:px-10 pb-10 pt-2">
          <div className="w-full max-w-[460px] space-y-6">
            <div className="flex items-center gap-3.5 lg:hidden pb-3 border-b border-border">
              <SchoolEmblem size={48} />
              <div>
                <p className="font-bold text-foreground text-base leading-snug">
                  {'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {'স্থাপিত ১৮৯৮ · EIIN: ১১৩৫৮৫'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl sm:text-[2rem] font-bold tracking-tight text-[#0B1E59]">
                {step === 'SET_PASSWORD' ? 'নতুন পাসওয়ার্ড সেট করুন' : 'পোর্টাল সাইন ইন'}
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                {step === 'IDENTIFY' &&
                  'পোর্টালে প্রবেশ করতে আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর দিন।'}
                {step === 'ENTER_PASSWORD' &&
                  `স্বাগতম, ${accountName || verifiedIdentifier} — প্রবেশ করতে আপনার পাসওয়ার্ড দিন।`}
                {step === 'SET_PASSWORD' &&
                  `স্বাগতম, ${accountName || verifiedIdentifier} — প্রথমবার লগইনের জন্য ওটিপি যাচাই করে পাসওয়ার্ড সেট করুন।`}
              </p>
            </div>

            <div className="relative rounded-2xl bg-white shadow-[0_20px_50px_-20px_rgba(16,42,120,0.35)] ring-1 ring-[#102A78]/10 overflow-hidden">
              <div className="p-6 sm:p-8">
              {step === 'IDENTIFY' && (
                <form onSubmit={identifyForm.handleSubmit(handleInitiateSubmit)} className="space-y-4">
                  <FormField
                    label={'ইমেইল অথবা মোবাইল নম্বর'}
                    required
                    error={identifyForm.formState.errors.identifier?.message}
                  >
                    <div className="relative">
                      <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        {...identifyForm.register('identifier')}
                        placeholder="ইমেইল বা মোবাইল (যেমন: 01700000000)"
                        className="pl-10"
                      />
                    </div>
                  </FormField>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isInitiating}
                    className="w-full h-11 text-base font-semibold mt-1"
                  >
                    <span>{isInitiating ? 'যাচাই হচ্ছে...' : 'পরবর্তী ধাপে যান'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
              )}

              {step === 'ENTER_PASSWORD' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-foreground truncate">{verifiedIdentifier}</span>
                    <button
                      type="button"
                      onClick={resetToIdentify}
                      className="text-sm font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                    >
                      {'পরিবর্তন করুন'}
                    </button>
                  </div>

                  <FormField label={'পাসওয়ার্ড'} required>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type={showPass ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="পাসওয়ার্ড লিখুন"
                        className="pl-10 pr-10"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={'পাসওয়ার্ড দেখুন বা লুকান'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </FormField>

                  <div className="flex items-center justify-end text-sm pt-0.5">
                    <Link
                      href="/forgot-password"
                      className="font-medium text-primary hover:underline whitespace-nowrap"
                    >
                      {'পাসওয়ার্ড ভুলে গেছেন?'}
                    </Link>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isLoggingIn}
                    className="w-full h-11 text-base font-semibold mt-1"
                  >
                    <span>{isLoggingIn ? 'প্রবেশ করছে...' : 'পোর্টালে প্রবেশ করুন'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
              )}

              {step === 'SET_PASSWORD' && (
                <form onSubmit={setupForm.handleSubmit(handleSetupPasswordSubmit)} className="space-y-4">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-info/30 bg-tint-blue px-3.5 py-2.5 text-sm text-primary">
                    <div>
                      <p className="font-semibold">
                        {'প্রথমবার লগইন যাচাইকরণ'}
                      </p>
                      <p className="opacity-90 mt-0.5">
                        {otpChannel === 'email'
                          ? maskedTarget
                            ? `আপনার ইমেইলে ওটিপি পাঠানো হয়েছে: ${maskedTarget}`
                            : 'আপনার ইমেইলে পাঠানো ৬-সংখ্যার ওটিপি কোডটি দিন।'
                          : maskedTarget
                            ? `ওটিপি পাঠানো হয়েছে: ${maskedTarget} (সার্ভার কনসোলে দেখুন)`
                            : 'সার্ভার কনসোল লগ থেকে ৬-সংখ্যার ওটিপি কোডটি দিন।'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={resetToIdentify}
                      className="font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                    >
                      {'ফিরুন'}
                    </button>
                  </div>

                  <FormField
                    label={'৬-সংখ্যার ওটিপি কোড'}
                    required
                    error={setupForm.formState.errors.otp?.message}
                  >
                    <Input
                      {...setupForm.register('otp')}
                      maxLength={6}
                      placeholder="123456"
                      className="tracking-widest text-center font-mono text-base"
                    />
                  </FormField>

                  <FormField
                    label={'নতুন পাসওয়ার্ড'}
                    required
                    error={setupForm.formState.errors.password?.message}
                  >
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type={showPass ? 'text' : 'password'}
                        {...setupForm.register('password')}
                        placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর + সংখ্যা)"
                        className="pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </FormField>

                  <FormField
                    label={'পাসওয়ার্ড নিশ্চিত করুন'}
                    required
                    error={setupForm.formState.errors.confirmPassword?.message}
                  >
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        type={showConfirmPass ? 'text' : 'password'}
                        {...setupForm.register('confirmPassword')}
                        placeholder="পুনরায় পাসওয়ার্ড দিন"
                        className="pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </FormField>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isSettingPassword}
                    className="w-full h-11 text-base font-semibold mt-1"
                  >
                    <span>
                      {isSettingPassword
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'পাসওয়ার্ড সেট করে প্রবেশ করুন'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
              )}
              </div>
            </div>


            <p className="text-center text-sm text-muted-foreground">
              {'অ্যাকাউন্ট সহায়তার জন্য '}
              <Link href="/contact" className="font-semibold text-primary hover:underline">
                {'বিদ্যালয় অফিসে যোগাযোগ করুন'}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export function AccountantLoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [step, setStep] = useState<'IDENTIFY' | 'ENTER_PASSWORD' | 'SET_PASSWORD'>('IDENTIFY');
  const [verifiedIdentifier, setVerifiedIdentifier] = useState('');
  const [accountName, setAccountName] = useState('');
  const [maskedTarget, setMaskedTarget] = useState<string | null>(null);
  const [otpChannel, setOtpChannel] = useState<'email' | 'phone'>('phone');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const identifyForm = useForm<PortalInitiateFormValues>({
    resolver: zodResolver(portalInitiateSchema),
    defaultValues: { identifier: '' },
  });

  const setupForm = useForm<PortalSetupPasswordFormValues>({
    resolver: zodResolver(portalSetupPasswordSchema),
    defaultValues: { otp: '', password: '', confirmPassword: '' },
  });

  const [portalInitiateApi, { isLoading: isInitiating }] = usePortalInitiateMutation();
  const [portalSetupPasswordApi, { isLoading: isSettingPassword }] = usePortalSetupPasswordMutation();
  const [loginApi, { isLoading: isLoggingIn }] = useLoginUserMutation();

  const completeAccountantSession = (res: LoginResponseData) => {
    const roles = res.user?.roles || [];
    if (!roles.includes('ACCOUNTANT')) {
      toast.error('এই লগইন শুধুমাত্র অ্যাকাউন্ট্যান্ট রোলের ব্যবহারকারীদের জন্য।');
      return;
    }

    dispatch(
      setCredentials({
        accessToken: res.accessToken,
        user: {
          id: res.user.id,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: 'ACCOUNTANT',
        },
        role: 'ACCOUNTANT',
        permissions: res.user.permissions ?? [],
      })
    );

    toast.success('অ্যাকাউন্ট্যান্ট পোর্টালে লগইন সফল হয়েছে।');
    router.push('/accountant/dashboard');
  };

  const handleInitiateSubmit = async (values: PortalInitiateFormValues) => {
    try {
      const res = await portalInitiateApi({ identifier: values.identifier.trim() }).unwrap();
      const ch = res.channel ?? (values.identifier.includes('@') ? 'email' : 'phone');
      setOtpChannel(ch);
      setVerifiedIdentifier(res.identifier);
      setAccountName(res.name);
      setMaskedTarget(
        ch === 'email'
          ? (res.maskedEmail || res.maskedPhone || null)
          : (res.maskedPhone || res.maskedEmail || null),
      );

      if (res.nextStep === 'SET_PASSWORD') {
        setupForm.reset({ otp: '', password: '', confirmPassword: '' });
        setStep('SET_PASSWORD');
        toast.info(
          ch === 'email'
            ? 'প্রথমবার লগইনের জন্য আপনার ইমেইলে একটি ওটিপি পাঠানো হয়েছে। পাসওয়ার্ড সেট করুন।'
            : 'প্রথমবার লগইনের জন্য কনসোলে (এসএমএস লগে) একটি ওটিপি পাঠানো হয়েছে। পাসওয়ার্ড সেট করুন।'
        );
      } else {
        setPasswordInput('');
        setStep('ENTER_PASSWORD');
      }
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'অ্যাকাউন্ট যাচাই করা যায়নি। সঠিক ইমেইল বা মোবাইল নম্বর দিন।'
      );
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.length < 6) {
      toast.error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    try {
      const res = await loginApi({
        email: verifiedIdentifier,
        password: passwordInput,
      }).unwrap();
      completeAccountantSession(res);
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'লগইন তথ্য সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    }
  };

  const handleSetupPasswordSubmit = async (values: PortalSetupPasswordFormValues) => {
    try {
      const res = await portalSetupPasswordApi({
        identifier: verifiedIdentifier,
        otp: values.otp.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      }).unwrap();
      completeAccountantSession(res);
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'পাসওয়ার্ড সেট করা যায়নি। ওটিপি ও তথ্য যাচাই করুন।'
      );
    }
  };

  return (
    <AuthShell
      eyebrow={'অ্যাকাউন্টস ও হিসাবরক্ষণ বিভাগ'}
      tagline={'আর্থিক ও ফি ব্যবস্থাপনা পোর্টাল'}
      features={[
        { icon: ShieldCheck, text: 'ফি সংগ্রহ ও মানি রিসিপ্ট প্রিন্ট' },
        { icon: BookOpen, text: 'বকেয়া হিসাব ও মাসিক বেতন ব্যবস্থাপনা' },
        { icon: Award, text: 'দৈনন্দিন আয়-ব্যয় ভাউচার' },
      ]}
      stats={[
        { value: '১২৮+ বছর', label: 'শিক্ষার ঐতিহ্য' },
        { value: '৬ষ্ঠ – ১০ম', label: 'ভর্তি ও পরীক্ষার ফি' },
        { value: 'উপসী', label: 'নড়িয়া, শরীয়তপুর' },
      ]}
      rightNote={'শিক্ষাবর্ষ ২০২৬ · হিসাবরক্ষণ অ্যাক্সেস'}
      title={'হিসাবরক্ষণ পোর্টালে প্রবেশ করুন'}
      subtitle={'অ্যাডমিন কর্তৃক প্রদত্ত আপনার ইমেইল বা মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন।'}
    >
          {step === 'IDENTIFY' && (
            <form onSubmit={identifyForm.handleSubmit(handleInitiateSubmit)} className="space-y-4">
              <FormField
                label={'ইমেইল অথবা মোবাইল নম্বর'}
                required
                error={identifyForm.formState.errors.identifier?.message}
              >
                <Input
                  {...identifyForm.register('identifier')}
                  placeholder={'যেমন: accountant@butphs.edu.bd বা 017...'}
                  autoComplete="username"
                />
              </FormField>
              <Button type="submit" variant="primary" className="w-full" disabled={isInitiating}>
                {isInitiating ? 'যাচাই করা হচ্ছে...' : 'পরবর্তী ধাপে যান'}
              </Button>
            </form>
          )}

          {step === 'ENTER_PASSWORD' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
                <p className="font-semibold text-foreground">{accountName}</p>
                <p className="text-muted-foreground">{verifiedIdentifier}</p>
              </div>
              <FormField label={'পাসওয়ার্ড'} required>
                <div className="relative">
                  <Input
                    type={showPass ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={'আপনার পাসওয়ার্ড লিখুন'}
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={'পাসওয়ার্ড দেখুন'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep('IDENTIFY')}
                >
                  {'ফিরে যান'}
                </Button>
                <Button type="submit" variant="primary" className="flex-1" disabled={isLoggingIn}>
                  {isLoggingIn ? 'যাচাই করা হচ্ছে...' : 'অ্যাকাউন্ট্যান্ট পোর্টালে প্রবেশ করুন'}
                </Button>
              </div>
            </form>
          )}

          {step === 'SET_PASSWORD' && (
            <form onSubmit={setupForm.handleSubmit(handleSetupPasswordSubmit)} className="space-y-4">
              <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm">
                <p className="font-semibold text-foreground">{accountName}</p>
                <p className="text-muted-foreground">
                  {otpChannel === 'email'
                    ? `আপনার ইমেইলে প্রথম লগইন ওটিপি পাঠানো হয়েছে (${maskedTarget || verifiedIdentifier})`
                    : `প্রথম লগইন ওটিপি পাঠানো হয়েছে (${maskedTarget || verifiedIdentifier}) — সার্ভার কনসোল দেখুন`}
                </p>
              </div>
              <FormField
                label={'৬-সংখ্যার ওটিপি (OTP)'}
                required
                error={setupForm.formState.errors.otp?.message}
              >
                <Input
                  {...setupForm.register('otp')}
                  placeholder={'যেমন: 123456'}
                  maxLength={6}
                />
              </FormField>
              <FormField
                label={'নতুন পাসওয়ার্ড'}
                required
                error={setupForm.formState.errors.password?.message}
              >
                <div className="relative">
                  <Input
                    type={showPass ? 'text' : 'password'}
                    {...setupForm.register('password')}
                    placeholder={'কমপক্ষে ৬ অক্ষর'}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={'পাসওয়ার্ড দেখুন'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>
              <FormField
                label={'পাসওয়ার্ড নিশ্চিত করুন'}
                required
                error={setupForm.formState.errors.confirmPassword?.message}
              >
                <div className="relative">
                  <Input
                    type={showConfirmPass ? 'text' : 'password'}
                    {...setupForm.register('confirmPassword')}
                    placeholder={'পুনরায় পাসওয়ার্ড লিখুন'}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={'পাসওয়ার্ড দেখুন'}
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep('IDENTIFY')}
                >
                  {'ফিরে যান'}
                </Button>
                <Button type="submit" variant="primary" className="flex-1" disabled={isSettingPassword}>
                  {isSettingPassword ? 'সংরক্ষণ হচ্ছে...' : 'পাসওয়ার্ড সেট ও প্রবেশ করুন'}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-border flex items-center justify-between text-sm">
            <Link href="/login" className="text-primary hover:underline font-medium">
              {'সাধারণ পোর্টাল লগইন'}
            </Link>
            <Link href="/forgot-password" className="text-muted-foreground hover:text-foreground">
              {'পাসওয়ার্ড ভুলে গেছেন?'}
            </Link>
          </div>
    </AuthShell>
  );
}

export function AdminGateLoginPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [showGateKey, setShowGateKey] = useState(false);
  const [adminLoginApi, { isLoading }] = useAdminLoginMutation();

  const form = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { identifier: '', password: '', accessKey: '' },
  });

  const onSubmit = async (values: AdminLoginFormValues) => {
    try {
      const res = await adminLoginApi({
        email: values.identifier.trim(),
        password: values.password,
        accessKey: values.accessKey.trim(),
      }).unwrap();

      const roles = res.user?.roles || [];
      if (!roles.includes('ADMIN') && !roles.includes('SUPER_ADMIN')) {
        toast.error('অ্যাডমিন অনুমতি পাওয়া যায়নি।');
        return;
      }

      dispatch(
        setCredentials({
          accessToken: res.accessToken,
          user: {
            id: res.user.id,
            name: res.user.name,
            email: res.user.email,
            phone: res.user.phone,
            role: 'SUPER_ADMIN',
          },
          role: 'SUPER_ADMIN',
          permissions: res.user.permissions ?? [],
        })
      );

      toast.success('অ্যাডমিন পোর্টালে লগইন সফল হয়েছে।');
      router.push('/admin');
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'অ্যাডমিন যাচাইকরণ ব্যর্থ হয়েছে।'
      );
    }
  };

  return (
    <AuthShell
      eyebrow={'সুরক্ষিত প্রশাসনিক কন্ট্রোল প্যানেল'}
      tagline={'“শিক্ষাই আলো, জ্ঞানই শক্তি” · অ্যাডমিন গেটওয়ে'}
      features={[
        { icon: ShieldCheck, text: 'বহু-স্তরীয় নিরাপত্তা ও অডিট লগ' },
        { icon: ShieldAlert, text: 'নিরাপত্তা অ্যাক্সেস কী দিয়ে সুরক্ষিত' },
        { icon: Users, text: 'শুধুমাত্র অনুমোদিত অ্যাডমিনিস্ট্রেটর' },
      ]}
      stats={[
        { value: '১২৮+ বছর', label: 'শিক্ষার ঐতিহ্য' },
        { value: '৬ষ্ঠ – ১০ম', label: 'বিজ্ঞান · মানবিক · ব্যবসায়' },
        { value: 'উপসী', label: 'নড়িয়া, শরীয়তপুর' },
      ]}
      rightNote={'শিক্ষাবর্ষ ২০২৬ · প্রশাসনিক অ্যাক্সেস'}
      title={'অ্যাডমিনিস্ট্রেটর সাইন ইন'}
      subtitle={'আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর, পাসওয়ার্ড ও নিরাপত্তা অ্যাক্সেস কী প্রদান করুন।'}
    >
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  label={'ইমেইল অথবা মোবাইল নম্বর'}
                  required
                  error={form.formState.errors.identifier?.message}
                >
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      {...form.register('identifier')}
                      placeholder="ইমেইল বা মোবাইল (যেমন: 01700000000)"
                      className="pl-10"
                    />
                  </div>
                </FormField>

                <FormField
                  label={'পাসওয়ার্ড'}
                  required
                  error={form.formState.errors.password?.message}
                >
                  <div className="relative">
                    <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPass ? 'text' : 'password'}
                      {...form.register('password')}
                      placeholder="পাসওয়ার্ড লিখুন"
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={'পাসওয়ার্ড দেখুন বা লুকান'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </FormField>

                <FormField
                  label={'নিরাপত্তা অ্যাক্সেস কী (Security Gate Key)'}
                  required
                  error={form.formState.errors.accessKey?.message}
                >
                  <div className="relative">
                    <ShieldAlert className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showGateKey ? 'text' : 'password'}
                      {...form.register('accessKey')}
                      placeholder="নিরাপত্তা অ্যাক্সেস কী লিখুন"
                      className="pl-10 pr-10 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGateKey((v) => !v)}
                      aria-label={'অ্যাক্সেস কী দেখুন বা লুকান'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {showGateKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isLoading}
                  className="w-full h-11 text-base font-semibold mt-1"
                >
                  <span>
                    {isLoading
                      ? 'যাচাই চলছে...'
                      : 'অ্যাডমিন প্যানেলে প্রবেশ করুন'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'REQUEST' | 'VERIFY_OTP'>('REQUEST');
  const [contact, setContact] = useState('');
  const [targetIdentifier, setTargetIdentifier] = useState('');
  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [otp, setOtp] = useState('');

  const [forgotPasswordApi, { isLoading: sending }] = useForgotPasswordMutation();
  const [verifyOtpApi, { isLoading: verifying }] = useVerifyOtpMutation();
  const [resendOtpApi, { isLoading: resending }] = useResendOtpMutation();

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contact.trim();
    if (!trimmed) return;

    try {
      const res = await forgotPasswordApi({ email: trimmed }).unwrap();
      const detectedChannel =
        res?.channel ?? (trimmed.includes('@') ? 'email' : 'phone');
      setChannel(detectedChannel);
      setTargetIdentifier(res?.identifier || trimmed);
      setOtp('');
      setStep('VERIFY_OTP');
      toast.success(
        detectedChannel === 'email'
          ? 'পাসওয়ার্ড রিসেটের ৬-সংখ্যার ওটিপি আপনার ইমেইলে পাঠানো হয়েছে।'
          : 'পাসওয়ার্ড রিসেটের ৬-সংখ্যার ওটিপি কনসোল লগে পাঠানো হয়েছে।',
      );
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'অনুরোধ প্রক্রিয়া করা যায়নি।'
      );
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error('৬-সংখ্যার সঠিক ওটিপি কোড লিখুন।');
      return;
    }

    try {
      const res = await verifyOtpApi({
        email: targetIdentifier,
        code: cleanOtp,
        type: 'PASSWORD_RESET',
      }).unwrap();

      if (!res?.resetToken) {
        toast.error('রিসেট টোকেন পাওয়া যায়নি। আবার চেষ্টা করুন।');
        return;
      }

      toast.success('ওটিপি যাচাই সফল হয়েছে। নতুন পাসওয়ার্ড সেট করুন।');
      router.push(`/reset-password?token=${encodeURIComponent(res.resetToken)}`);
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'ওটিপি যাচাই ব্যর্থ হয়েছে।',
      );
    }
  };

  const handleResendOtp = async () => {
    try {
      const res = await resendOtpApi({
        email: targetIdentifier,
        type: 'PASSWORD_RESET',
      }).unwrap();
      toast.success(
        res?.channel === 'phone' || channel === 'phone'
          ? 'নতুন ওটিপি কনসোল লগে পাঠানো হয়েছে।'
          : 'আপনার ইমেইলে নতুন ওটিপি পাঠানো হয়েছে।',
      );
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'পুনরায় কোড পাঠানো যায়নি।',
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full p-7 space-y-4">
        <SchoolEmblem size={48} />
        <h1 className="text-xl font-bold text-foreground">{'পাসওয়ার্ড পুনরুদ্ধার'}</h1>
        {step === 'VERIFY_OTP' ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-sm text-foreground space-y-1">
              <p className="font-medium flex items-center gap-2 text-primary">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {channel === 'email'
                    ? 'আপনার ইমেইলে ওটিপি পাঠানো হয়েছে'
                    : 'মোবাইল নম্বরে (কনসোল লগে) ওটিপি পাঠানো হয়েছে'}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {`${targetIdentifier} — নিচে ৬-সংখ্যার কোডটি লিখুন (মেয়াদ ১০ মিনিট)।`}
              </p>
            </div>

            <FormField label={'৬-সংখ্যার ওটিপি (OTP)'} required>
              <Input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                className="font-mono tracking-[0.35em] text-center text-lg"
                required
              />
            </FormField>

            <Button type="submit" variant="primary" className="w-full" disabled={verifying}>
              {verifying ? 'যাচাই হচ্ছে...' : 'ওটিপি যাচাই ও এগিয়ে যান'}
            </Button>

            <div className="flex items-center justify-between text-sm pt-1">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending}
                className="text-primary hover:underline font-medium disabled:opacity-50 cursor-pointer"
              >
                {resending ? 'পাঠানো হচ্ছে...' : 'পুনরায় কোড পাঠান'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('REQUEST');
                  setOtp('');
                }}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {'তথ্য পরিবর্তন'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <FormField label={'ইমেইল অথবা মোবাইল নম্বর'} required>
              <Input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="admin@example.com / 017XXXXXXXX"
                required
              />
            </FormField>
            <Button type="submit" variant="primary" className="w-full" disabled={sending}>
              {sending ? 'পাঠানো হচ্ছে...' : 'রিসেট কোড পাঠান'}
            </Button>
            <Link href="/login" className="block text-center text-sm text-primary hover:underline">
              {'লগইনে ফিরে যান'}
            </Link>
          </form>
        )}
      </Card>
    </div>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get('token') ?? '';
  const [manualToken, setManualToken] = useState('');
  const [pass, setPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [resetPasswordApi, { isLoading: resetting }] = useResetPasswordMutation();

  const activeToken = (urlToken || manualToken).trim();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken) {
      toast.error('রিসেট টোকেন আবশ্যক');
      return;
    }
    if (pass.length < 6) {
      toast.error('কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন');
      return;
    }
    if (pass !== confirmPass) {
      toast.error('পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না');
      return;
    }

    try {
      await resetPasswordApi({ resetToken: activeToken, newPassword: pass }).unwrap();
      toast.success('পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।');
      router.push('/login');
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          err?.message ||
          'পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।'
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full p-7 space-y-4">
        <SchoolEmblem size={48} />
        <h1 className="text-xl font-bold text-foreground">{'নতুন পাসওয়ার্ড নির্ধারণ'}</h1>
        {urlToken && (
          <div className="rounded-xl border border-success/25 bg-success/5 p-3 text-sm text-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{'ওটিপি যাচাই সম্পন্ন হয়েছে। এবার আপনার নতুন পাসওয়ার্ড সেট করুন।'}</span>
          </div>
        )}
        <form onSubmit={handleReset} className="space-y-4">
          {!urlToken && (
            <FormField label={'রিসেট টোকেন'} required>
              <Input
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="যেমন: eyJhbGci..."
                required
              />
            </FormField>
          )}
          <FormField label={'নতুন পাসওয়ার্ড'} required>
            <div className="relative">
              <Input
                type={showPass ? 'text' : 'password'}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড লিখুন"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={'পাসওয়ার্ড দেখুন বা লুকান'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </FormField>
          <FormField label={'পাসওয়ার্ড নিশ্চিত করুন'} required>
            <Input
              type={showPass ? 'text' : 'password'}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন"
              required
            />
          </FormField>
          <Button type="submit" variant="primary" className="w-full" disabled={resetting}>
            {resetting ? 'সংরক্ষণ হচ্ছে...' : 'পাসওয়ার্ড সংরক্ষণ করুন'}
          </Button>
          <Link href="/forgot-password" className="block text-center text-sm text-primary hover:underline">
            {'পুনরায় ওটিপি অনুরোধ করুন'}
          </Link>
        </form>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
          <Card className="max-w-md w-full p-7 text-center text-sm text-muted-foreground">
            {'লোড হচ্ছে...'}
          </Card>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

export function VerifyAccountPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full p-7 text-center space-y-4">
        <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
        <h1 className="text-xl font-bold text-foreground">{'অ্যাকাউন্ট যাচাইকরণ'}</h1>
        <p className="text-base text-muted-foreground">
          {'আপনার ইমেইল/মোবাইল নম্বর সফলভাবে যাচাই হয়েছে। এখন পোর্টালে লগইন করতে পারবেন।'}
        </p>
        <Link href="/login"><Button variant="primary">{'লগইন করুন'}</Button></Link>
      </Card>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="max-w-md w-full p-7 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-destructive mx-auto" />
        <h1 className="text-xl font-bold text-foreground">403 — {'প্রবেশাধিকার নেই'}</h1>
        <p className="text-base text-muted-foreground">
          {'এই পৃষ্ঠাটি দেখার জন্য আপনার অ্যাকাউন্টে প্রয়োজনীয় অনুমতি নেই।'}
        </p>
        <div className="flex justify-center gap-2">
          <Link href="/login"><Button variant="primary">{'অন্য অ্যাকাউন্টে লগইন'}</Button></Link>
          <Link href="/"><Button variant="outline">{'হোমপেজ'}</Button></Link>
        </div>
      </Card>
    </div>
  );
}
