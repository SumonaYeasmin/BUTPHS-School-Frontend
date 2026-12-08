import { useGetInstitutionProfileQuery } from '../api/institution.api';
import type { SchoolProfile } from '@/src/types/entities';
import { IMMUTABLE_BRANDING } from '@/src/config/school';
import { publicLayoutIdentity } from '@/src/config/public-layout';

const INITIAL_SCHOOL_PROFILE: SchoolProfile = {
  id: '',
  name: '',
  nameEn: '',
  eiin: '',
  establishedYear: 0,
  address: '',
  phone: '',
  email: '',
  createdAt: '',
  updatedAt: '',
};

/**
 * Fetch the live institution profile from `/institution/profile` for print headers.
 */
export function useLiveSchoolProfile(): SchoolProfile {
  const { data } = useGetInstitutionProfileQuery();
  return data ?? INITIAL_SCHOOL_PROFILE;
}

/**
 * Name / EIIN / logo for portal chrome (sidebar, mobile drawer). Values come
 * from the live institution profile; the bundled branding is used only until
 * the profile loads or when a field is empty.
 */
export function usePortalSchoolIdentity(): { name: string; eiin: string; logo: string } {
  const { data } = useGetInstitutionProfileQuery();
  return {
    name: data?.name?.trim() || IMMUTABLE_BRANDING.nameBn,
    eiin: data?.eiin?.trim() || publicLayoutIdentity.eiin || '',
    logo: data?.logo?.trim() || IMMUTABLE_BRANDING.assets.logo,
  };
}
