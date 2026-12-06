/**
 * Official immutable visual branding assets.
 * Backend-owned fields (EIIN, schoolCode, address, phone, email, map) come from live API.
 */
export const IMMUTABLE_BRANDING = {
  nameEn: 'Bijhari Upashi Tara Prasanna High School',
  shortName: 'BUTPHS',
  nameBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
  mottoBn: 'শিক্ষাই আলো · জ্ঞানই শক্তি',
  mottoEn: 'Education is Light · Knowledge is Power',
  established: '1898',
  establishedBn: '১৮৯৮ খ্রি.',
  assets: {
    logo: '/assets/aistudio/image_3507846a.png',
    campusHero: '/images/bhs_new_campus_facade_1795245345055.jpg',
    classroomStudy: '/images/bhs_new_smart_classroom_1795245347091.jpg',
    scienceLab: '/images/bhs_science_lab_1795229925531.jpg',
    sportsField: '/images/bhs_sports_field_1795229972514.jpg',
    schoolLibrary: '/images/bhs_school_library_1795233674654.jpg',
    headTeacher: '/images/bhs_new_headmaster_1795245346171.jpg',
    chairmanPortrait: '/images/bhs_new_chairman_1795245346497.jpg',
    teacherFemaleSenior: '/images/bhs_new_teacher_female_1795245345429.jpg',
    teacherMaleScience: '/images/bhs_new_teacher_male_1795245345655.jpg',
    teacherFemaleEnglish: '/images/bhs_teacher_female_english_1795233674022.jpg',
    staffOffice: '/images/bhs_staff_office_1795233673716.jpg',
    morningAssembly: '/images/bhs_morning_assembly_1795254623243.jpg',
    debateCulture: '/images/bhs_debate_culture_1795254622580.jpg',
    starDoctor: '/images/bhs_star_doctor_1795254623478.jpg',
    starEngineer: '/images/bhs_star_engineer_1795254622326.jpg',
    starBcsOfficer: '/images/bhs_star_bcs_officer_1795254622737.jpg',
    starProfessor: '/images/bhs_star_professor_1795254630652.jpg',
    committeeGuardianMale: '/images/bhs_committee_guardian_male_1795267201873.jpg',
    committeeGuardianFemale: '/images/bhs_committee_guardian_female_1795267203475.jpg',
    committeeDonorElder: '/images/bhs_committee_donor_elder_1795267203157.jpg',
    studentBoySenior: '/images/student_boy_senior_portrait_1795432786626.jpg',
    studentGirlSenior: '/images/student_girl_senior_portrait_1795432787131.jpg',
    studentBoyJunior: '/images/student_boy_junior_portrait_1795432872243.jpg',
    studentGirlJunior: '/images/student_girl_junior_portrait_1795432789911.jpg',
  },
} as const;

/** @deprecated Use IMMUTABLE_BRANDING for visual assets; backend-owned institutional data must come from live APIs. */
export const SCHOOL_INFO = {
  ...IMMUTABLE_BRANDING,
  eiin: '',
  schoolCode: '',
  addressEn: '',
  addressBn: '',
  officeHoursEn: '',
  officeHoursBn: '',
  mapCoordinates: {
    lat: 23.2958,
    lng: 90.4116,
    embedUrl: '',
    directionsUrl: '',
  },
  contactPlaceholders: {
    officePhone: '',
    academicPhone: '',
    email: '',
    paymentBankInfo: '',
    facebookUrl: '#official-facebook',
    youtubeUrl: '#official-youtube',
  },
  homeVideoUrl:
    process.env.NEXT_PUBLIC_HOME_YOUTUBE_URL ||
    'https://www.youtube.com/watch?v=70x-TFaZ_58',
  homeVideoTitle: '১২৫ বছরের ঐতিহ্যবাহী বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
} as const;
