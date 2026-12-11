'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AuthShell } from './AuthPages';
import {
  portalNewPasswordSchema,
  portalVerifyOtpSchema,
  type PortalNewPasswordFormValues,
  type PortalVerifyOtpFormValues,
} from '../schemas';
import {
  usePortalInitiateMutation,
  usePortalSetupPasswordMutation,
  usePortalVerifyOtpMutation,
  type LoginResponseData,
} from '../api/auth.api';
import {
  clearPortalSetupSession,
  loadPortalSetupSession,
  savePortalSetupSession,
  type PortalSetupSession,
} from '../utils/portal-setup-session';
import { useAppDispatch } from '@/src/store/hooks';
import { setCredentials } from '@/src/store/slices/authSlice';
import { Button, FormField, Input } from '@/src/components/ui/primitives';

function getSecondsUntil(targetTimestamp?: number): number {
  if (!targetTimestamp) return 0;
  return Math.max(0, Math.ceil((targetTimestamp - Date.now()) / 1000));
}

function formatCountdownMmSs(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const PORTAL_SHELL_CONFIG = {
  portal: {
    eyebrow: 'ডিজিটাল ক্যাম্পাস পোর্টাল',
    tagline: '“শিক্ষাই আলো, জ্ঞানই শক্তি”',
    features: [
      { icon: ShieldCheck, text: 'এনক্রিপ্টেড ও নিরাপদ অ্যাকাউন্ট যাচাইকরণ' },
      { icon: BookOpen, text: 'হাজিরা, পরীক্ষা ও ফলাফল এক জায়গায়' },
      { icon: Users, text: 'শিক্ষক ও অভিভাবকদের জন্য সমন্বিত প্ল্যাটফর্ম' },
    ],
    stats: [
      { value: '১২৮+ বছর', label: 'শিক্ষার ঐতিহ্য' },
      { value: '৬ষ্ঠ – ১০ম', label: 'বিজ্ঞান · মানবিক · ব্যবসায়' },
      { value: 'উপসী', label: 'নড়িয়া, শরীয়তপুর' },
    ],
    rightNote: 'শিক্ষাবর্ষ ২০২৬ · সমন্বিত পোর্টাল অ্যাক্সেস',
  },
  accountant: {
    eyebrow: 'অ্যাকাউন্টস ও হিসাবরক্ষণ বিভাগ',
    tagline: 'আর্থিক ও ফি ব্যবস্থাপনা পোর্টাল',
    features: [
      { icon: ShieldCheck, text: 'ফি সংগ্রহ ও মানি রিসিপ্ট প্রিন্ট' },
      { icon: BookOpen, text: 'বকেয়া হিসাব ও মাসিক বেতন ব্যবস্থাপনা' },
      { icon: Award, text: 'দৈনন্দিন আয়-ব্যয় ভাউচার' },
    ],
    stats: [
      { value: '১২৮+ বছর', label: 'শিক্ষার ঐতিহ্য' },
      { value: '৬ষ্ঠ – ১০ম', label: 'ভর্তি ও পরীক্ষার ফি' },
      { value: 'উপসী', label: 'নড়িয়া, শরীয়তপুর' },
    ],
    rightNote: 'শিক্ষাবর্ষ ২০২৬ · হিসাবরক্ষণ অ্যাক্সেস',
  },
};

export function VerifyPortalOtpPage() {
  const router = useRouter();
  const [session, setSession] = useState<PortalSetupSession | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [otpRemaining, setOtpRemaining] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const form = useForm<PortalVerifyOtpFormValues>({
    resolver: zodResolver(portalVerifyOtpSchema),
    defaultValues: { otp: '' },
  });

  const [verifyOtpApi, { isLoading: isVerifying }] = usePortalVerifyOtpMutation();
  const [initiateApi, { isLoading: isResending }] = usePortalInitiateMutation();

  useEffect(() => {
    const stored = loadPortalSetupSession();
    if (!stored) {
      router.replace('/login');
      return;
    }
    setSession(stored);
    setCooldown(
      getSecondsUntil(
        stored.resendAvailableAt ??
          (stored.otpSentAt ? stored.otpSentAt + 60 * 1000 : undefined),
      ),
    );
    setOtpRemaining(
      getSecondsUntil(
        stored.otpExpiresAt ??
          (stored.otpSentAt ? stored.otpSentAt + 300 * 1000 : undefined),
      ),
    );
    setCheckedSession(true);
  }, [router]);

  useEffect(() => {
    if (cooldown <= 0 && otpRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      setOtpRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown, otpRemaining]);

  const handleBackToLogin = () => {
    const target = session?.portal === 'accountant' ? '/accountant/login' : '/login';
    clearPortalSetupSession();
    router.push(target);
  };

  const handleVerifySubmit = async (values: PortalVerifyOtpFormValues) => {
    if (!session) return;
    setFormError(null);
    setResendNotice(null);
    try {
      const res = await verifyOtpApi({
        identifier: session.identifier,
        otp: values.otp.trim(),
      }).unwrap();

      savePortalSetupSession({
        ...session,
        setupToken: res.setupToken,
      });

      router.push('/login/set-password');
    } catch (err: any) {
      setFormError(
        err?.data?.message ||
          err?.message ||
          'প্রদত্ত ওটিপি কোডটি সঠিক নয় অথবা মেয়াদ শেষ হয়ে গেছে।'
      );
    }
  };

  const handleResendOtp = async () => {
    if (!session || cooldown > 0 || isResending) return;
    setFormError(null);
    setResendNotice(null);
    try {
      const res = await initiateApi({ identifier: session.identifier }).unwrap();
      if (res.nextStep !== 'SET_PASSWORD') {
        clearPortalSetupSession();
        router.replace(session.portal === 'accountant' ? '/accountant/login' : '/login');
        return;
      }
      const ch = res.channel ?? session.channel;
      const masked =
        ch === 'email'
          ? (res.maskedEmail || res.maskedPhone || session.maskedTarget)
          : (res.maskedPhone || res.maskedEmail || session.maskedTarget);

      const now = Date.now();
      const resendSec = res.resendCooldownSeconds ?? 60;
      const expiresSec = res.otpExpiresInSeconds ?? 300;
      const updated: PortalSetupSession = {
        ...session,
        channel: ch,
        maskedTarget: masked ?? null,
        setupToken: undefined,
        otpSentAt: now,
        otpExpiresAt: now + expiresSec * 1000,
        resendAvailableAt: now + resendSec * 1000,
      };
      savePortalSetupSession(updated);
      setSession(updated);
      setCooldown(resendSec);
      setOtpRemaining(expiresSec);
      form.reset({ otp: '' });
      setResendNotice(
        ch === 'email'
          ? 'আপনার ইমেইলে নতুন একটি ওটিপি পাঠানো হয়েছে।'
          : 'আপনার মোবাইল নম্বরে নতুন একটি ওটিপি পাঠানো হয়েছে।'
      );
    } catch (err: any) {
      setFormError(
        err?.data?.message ||
          err?.message ||
          'নতুন ওটিপি পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।'
      );
    }
  };

  if (!checkedSession || !session) {
    return null;
  }

  const shell = PORTAL_SHELL_CONFIG[session.portal];

  return (
    <AuthShell
      {...shell}
      title={'ওটিপি যাচাই করুন'}
      subtitle={
        session.name
          ? `স্বাগতম, ${session.name} — প্রথমবার লগইনের জন্য প্রাপ্ত ৬-সংখ্যার ওটিপি কোডটি যাচাই করুন।`
          : 'প্রথমবার লগইনের জন্য প্রাপ্ত ৬-সংখ্যার ওটিপি কোডটি যাচাই করুন।'
      }
    >
      <form onSubmit={form.handleSubmit(handleVerifySubmit)} className="space-y-5">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {resendNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{resendNotice}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-lg border border-info/30 bg-tint-blue px-3.5 py-2.5 text-sm text-primary">
          <div>
            <p className="font-semibold">{'প্রথমবার লগইন যাচাইকরণ'}</p>
            <p className="opacity-90 mt-0.5">
              {session.channel === 'email'
                ? session.maskedTarget
                  ? `আপনার ইমেইলে ওটিপি পাঠানো হয়েছে: ${session.maskedTarget}`
                  : 'আপনার ইমেইলে পাঠানো ৬-সংখ্যার ওটিপি কোডটি দিন।'
                : session.maskedTarget
                  ? `আপনার মোবাইল নম্বরে ওটিপি পাঠানো হয়েছে: ${session.maskedTarget}`
                  : 'আপনার মোবাইল নম্বরে পাঠানো ৬-সংখ্যার ওটিপি কোডটি দিন।'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleBackToLogin}
            className="font-semibold text-primary hover:underline shrink-0 cursor-pointer"
          >
            {'ফিরুন'}
          </button>
        </div>

        <FormField
          label={'৬-সংখ্যার ওটিপি কোড'}
          required
          error={form.formState.errors.otp?.message}
        >
          <Input
            {...form.register('otp')}
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className="tracking-widest text-center font-mono text-lg h-12"
          />
        </FormField>

        <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <span>{'ওটিপির মেয়াদ'}</span>
          <span className={otpRemaining <= 0 ? 'font-semibold text-destructive' : 'font-semibold text-foreground'}>
            {otpRemaining > 0
              ? `${formatCountdownMmSs(otpRemaining)} মিনিট`
              : 'মেয়াদ শেষ হয়েছে — নতুন ওটিপি পাঠান'}
          </span>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={isVerifying}
          className="w-full h-11 text-base font-semibold"
        >
          <span>{isVerifying ? 'যাচাই হচ্ছে...' : 'ওটিপি যাচাই করুন'}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>

        <div className="pt-2 border-t border-border flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">{'ওটিপি পাননি?'}</span>
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={cooldown > 0 || isResending}
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
            {isResending
              ? 'পাঠানো হচ্ছে...'
              : cooldown > 0
                ? `পুনরায় পাঠান (${cooldown} সে.)`
                : 'পুনরায় ওটিপি পাঠান'}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export function SetPortalPasswordPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [session, setSession] = useState<PortalSetupSession | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<PortalNewPasswordFormValues>({
    resolver: zodResolver(portalNewPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const [setupPasswordApi, { isLoading: isSettingPassword }] =
    usePortalSetupPasswordMutation();

  useEffect(() => {
    const stored = loadPortalSetupSession();
    if (!stored) {
      router.replace('/login');
      return;
    }
    if (!stored.setupToken) {
      router.replace('/login/verify-otp');
      return;
    }
    setSession(stored);
    setCheckedSession(true);
  }, [router]);

  const completeSession = (res: LoginResponseData) => {
    const roles = res.user?.roles || [];
    if (roles.includes('ADMIN') || roles.includes('SUPER_ADMIN')) {
      setFormError('এই পোর্টাল দিয়ে অ্যাডমিন প্রবেশ অনুমোদিত নয়।');
      return;
    }

    const preferredRole =
      session?.portal === 'accountant'
        ? roles.includes('ACCOUNTANT')
          ? 'ACCOUNTANT'
          : undefined
        : (['TEACHER', 'ACCOUNTANT', 'PARENT'] as const).find((candidate) =>
            roles.includes(candidate)
          );

    if (!preferredRole) {
      setFormError('এই অ্যাকাউন্টের কোনো পোর্টাল অ্যাক্সেস নেই।');
      return;
    }

    clearPortalSetupSession();

    dispatch(
      setCredentials({
        accessToken: res.accessToken,
        user: {
          id: res.user.id,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: preferredRole as any,
        },
        role: preferredRole as any,
        permissions: res.user.permissions ?? [],
      })
    );

    toast.success('পাসওয়ার্ড সেট ও লগইন সফল হয়েছে।');

    let redirectUrl = '/teacher/dashboard';
    if (preferredRole === 'PARENT') redirectUrl = '/parent/dashboard';
    else if (preferredRole === 'ACCOUNTANT') redirectUrl = '/accountant/dashboard';

    router.push(redirectUrl);
  };

  const handleSubmit = async (values: PortalNewPasswordFormValues) => {
    if (!session?.setupToken) return;
    setFormError(null);
    try {
      const res = await setupPasswordApi({
        identifier: session.identifier,
        setupToken: session.setupToken,
        password: values.password,
        confirmPassword: values.confirmPassword,
      }).unwrap();
      completeSession(res);
    } catch (err: any) {
      const message =
        err?.data?.message ||
        err?.message ||
        'পাসওয়ার্ড সেট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
      setFormError(message);

      if (err?.status === 400) {
        savePortalSetupSession({
          ...session,
          setupToken: undefined,
        });
        router.replace('/login/verify-otp');
      }
    }
  };

  if (!checkedSession || !session) {
    return null;
  }

  const shell = PORTAL_SHELL_CONFIG[session.portal];

  return (
    <AuthShell
      {...shell}
      title={'নতুন পাসওয়ার্ড সেট করুন'}
      subtitle={
        session.name
          ? `স্বাগতম, ${session.name} — ওটিপি যাচাই সম্পন্ন হয়েছে। এখন আপনার অ্যাকাউন্টের জন্য একটি নিরাপদ পাসওয়ার্ড সেট করুন।`
          : 'ওটিপি যাচাই সম্পন্ন হয়েছে। এখন আপনার অ্যাকাউন্টের জন্য একটি নিরাপদ পাসওয়ার্ড সেট করুন।'
      }
    >
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{'ওটিপি যাচাই সম্পন্ন হয়েছে'}</span>
          </div>
          <Link
            href={session.portal === 'accountant' ? '/accountant/login' : '/login'}
            onClick={() => clearPortalSetupSession()}
            className="font-semibold text-primary hover:underline shrink-0"
          >
            {'লগইনে ফিরুন'}
          </Link>
        </div>

        <FormField
          label={'নতুন পাসওয়ার্ড'}
          required
          error={form.formState.errors.password?.message}
        >
          <div className="relative">
            <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type={showPass ? 'text' : 'password'}
              {...form.register('password')}
              placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর + সংখ্যা)"
              autoComplete="new-password"
              className="pl-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={'পাসওয়ার্ড দেখুন বা লুকান'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </FormField>

        <FormField
          label={'পাসওয়ার্ড নিশ্চিত করুন'}
          required
          error={form.formState.errors.confirmPassword?.message}
        >
          <div className="relative">
            <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type={showConfirmPass ? 'text' : 'password'}
              {...form.register('confirmPassword')}
              placeholder="পুনরায় পাসওয়ার্ড দিন"
              autoComplete="new-password"
              className="pl-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPass((v) => !v)}
              aria-label={'পাসওয়ার্ড দেখুন বা লুকান'}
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
    </AuthShell>
  );
}
