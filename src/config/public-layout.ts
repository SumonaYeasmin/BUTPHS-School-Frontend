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
  phone: { value: string; example?: true };
  email: { value: string; example?: true };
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
  phone: { value: '+880 1XXXXXXXXX', example: true },
  email: { value: 'office@example.org', example: true },
  officialWebsite: 'https://deb113585.dhakaeducationboard.gov.bd/',
};
