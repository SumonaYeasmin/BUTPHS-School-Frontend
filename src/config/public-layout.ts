import { IMMUTABLE_BRANDING } from './school';

interface PublicLayoutIdentity {
  nameBn: string;
  nameEn: string;
  logo: string;
  establishedBn: string;
  mottoBn: string;
  eiin?: string;
  schoolCode?: string;
  address?: string;
  phone?: { value: string; example?: true };
  email?: { value: string; example?: true };
  officialWebsite: string;
}

export const publicLayoutIdentity: PublicLayoutIdentity = {
  nameBn: IMMUTABLE_BRANDING.nameBn,
  nameEn: IMMUTABLE_BRANDING.nameEn,
  logo: IMMUTABLE_BRANDING.assets.logo,
  establishedBn: IMMUTABLE_BRANDING.establishedBn,
  mottoBn: IMMUTABLE_BRANDING.mottoBn,
  eiin: '113585',
  schoolCode: '6102',
  address: 'ডাকঘর উপসী, উপজেলা নড়িয়া, জেলা শরীয়তপুর',
  phone: { value: '+8801716868569' },
  email: { value: 'butphs113585@gmail.com' },
  officialWebsite: 'https://deb113585.dhakaeducationboard.gov.bd/',
};
