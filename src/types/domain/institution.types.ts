import { FacilityType, InstitutionContentType } from '../enums';

export interface SchoolProfile {
  publishStudentCount?: boolean;
  campusLandDecimals?: number | null;
  campusBuildingCount?: number | null;
  campusClassroomCount?: number | null;
  campusLabCount?: number | null;
  campusMultimediaRoomCount?: number | null;
  id: string;
  name: string;
  nameEn?: string;
  motto?: string;
  eiin?: string | null;
  schoolCode?: string | null;
  logo?: string | null;
  establishedYear?: number | null;
  address: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  mission?: string | null;
  vision?: string | null;
  socialLinks?: {
    facebook?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
    homeVideoUrl?: string;
    homeVideoTitle?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface InstitutionContent {
  id: string;
  type: InstitutionContentType;
  title: string;
  description: string;
  image?: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolFacility {
  showOnHome?: boolean;
  homeSortOrder?: number;
  id: string;
  name: string;
  type: FacilityType;
  description?: string | null;
  image?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Administrator {
  id: string;
  staffId?: string | null;
  name: string;
  designation: string;
  qualification?: string | null;
  department?: string | null;
  phone?: string | null;
  email?: string | null;
  photo?: string | null;
  message?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ManagingCommitteeMember {
  id: string;
  name: string;
  designation: string;
  photo?: string | null;
  phone?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuickLink {
  openInNewTab?: boolean;
  id: string;
  title: string;
  url: string;
  icon?: string | null;
  isButton: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
