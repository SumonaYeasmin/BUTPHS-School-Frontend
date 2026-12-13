import type { PortalInitiateResponseData } from '../api/auth.api';

export interface PortalSetupSession {
  identifier: string;
  name: string;
  channel: 'email' | 'phone';
  maskedTarget: string | null;
  portal: 'portal' | 'accountant';
  setupToken?: string;
  otpExpiresAt?: number;
  resendAvailableAt?: number;
}

const PORTAL_SETUP_STORAGE_KEY = 'butphs_portal_first_login_setup';

export function getPortalSetupDeadlines(response: PortalInitiateResponseData) {
  const now = Date.now();
  const expiresIn = response.otpExpiresInMs ?? (response.otpExpiresInSeconds ?? 0) * 1000;
  const cooldown = response.resendCooldownMs ?? (response.resendCooldownSeconds ?? 0) * 1000;
  return {
    otpExpiresAt: now + expiresIn,
    resendAvailableAt: now + cooldown,
  };
}

export function savePortalSetupSession(session: PortalSetupSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PORTAL_SETUP_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPortalSetupSession(): PortalSetupSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PORTAL_SETUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PortalSetupSession>;
    if (!parsed || typeof parsed.identifier !== 'string' || !parsed.identifier.trim()) {
      return null;
    }
    return {
      identifier: parsed.identifier,
      name: typeof parsed.name === 'string' ? parsed.name : '',
      channel: parsed.channel === 'email' ? 'email' : 'phone',
      maskedTarget: typeof parsed.maskedTarget === 'string' ? parsed.maskedTarget : null,
      portal: parsed.portal === 'accountant' ? 'accountant' : 'portal',
      setupToken: typeof parsed.setupToken === 'string' ? parsed.setupToken : undefined,
      otpExpiresAt: typeof parsed.otpExpiresAt === 'number' ? parsed.otpExpiresAt : undefined,
      resendAvailableAt:
        typeof parsed.resendAvailableAt === 'number' ? parsed.resendAvailableAt : undefined,
    };
  } catch {
    return null;
  }
}

export function clearPortalSetupSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PORTAL_SETUP_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
