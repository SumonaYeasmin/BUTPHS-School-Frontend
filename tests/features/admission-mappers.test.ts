import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdmissionCatalogData } from '@/src/features/admission/rules';
import {
  buildDefaultAdmissionValues,
  toAdminCreateStudentPayload,
} from '@/src/features/admission/mappers';
import { parseAddressToStructured } from '@/src/features/admission/rules';

const catalog: AdmissionCatalogData = {
  academicYears: [
    {
      id: 'year-2026',
      name: '2026',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  classes: [
    {
      id: 'class-6',
      name: 'Class 6',
      nameBn: 'ষষ্ঠ শ্রেণি',
      numericValue: 6,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  sections: [
    {
      id: 'section-a',
      classId: 'class-6',
      name: 'ক',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  academicGroups: [],
  classSubjects: [],
};

test('new admission address fields do not contain fabricated location defaults', () => {
  const values = buildDefaultAdmissionValues(catalog, 'admin');

  assert.deepEqual(values.permanentAddressParts, {
    village: '',
    postOffice: '',
    postCode: '',
    upazila: '',
    district: '',
  });
  assert.deepEqual(values.presentAddressParts, {
    village: '',
    postOffice: '',
    postCode: '',
    upazila: '',
    district: '',
  });
});

test('admin payload uses all permanent address fields when present address is the same', () => {
  const values = buildDefaultAdmissionValues(catalog, 'admin');
  values.permanentAddressParts = {
    village: 'তালতলা বাড়ি ১২',
    postOffice: 'নড়িয়া',
    postCode: '8020',
    upazila: 'নড়িয়া',
    district: 'শরীয়তপুর',
  };
  values.presentAddressParts = {
    village: 'পুরোনো বর্তমান ঠিকানা',
    postOffice: '',
    postCode: '',
    upazila: '',
    district: '',
  };
  values.sameAsPermanent = true;

  const payload = toAdminCreateStudentPayload(values, catalog);

  assert.equal(
    payload.presentAddress,
    'গ্রাম/বাসা: তালতলা বাড়ি ১২, ডাকঘর: নড়িয়া (8020), উপজেলা: নড়িয়া, জেলা: শরীয়তপুর'
  );
  assert.equal(
    payload.permanentAddress,
    'গ্রাম/বাসা: তালতলা বাড়ি ১২, ডাকঘর: নড়িয়া (8020), উপজেলা: নড়িয়া, জেলা: শরীয়তপুর'
  );

  values.permanentAddressParts.postOffice = '';
  const addressWithoutPostOffice = toAdminCreateStudentPayload(values, catalog).presentAddress;
  assert.equal(
    addressWithoutPostOffice,
    'গ্রাম/বাসা: তালতলা বাড়ি ১২, পোস্ট কোড: 8020, উপজেলা: নড়িয়া, জেলা: শরীয়তপুর'
  );
  assert.deepEqual(parseAddressToStructured(String(addressWithoutPostOffice)), {
    village: 'তালতলা বাড়ি ১২',
    postOffice: '',
    postCode: '8020',
    upazila: 'নড়িয়া',
    district: 'শরীয়তপুর',
  });
});

test('new manual admission does not invent a previous exam passing year', () => {
  const values = buildDefaultAdmissionValues(catalog, 'admin');

  assert.equal(values.prevExamPassingYear, '');
});

test('admin payload writes the admission GPA to both student GPA fields', () => {
  const class7 = {
    ...catalog.classes[0],
    id: 'class-7',
    name: 'Class 7',
    nameBn: 'সপ্তম শ্রেণি',
    numericValue: 7,
  };
  const catalogWithClass7: AdmissionCatalogData = {
    ...catalog,
    classes: [...catalog.classes, class7],
  };
  const values = buildDefaultAdmissionValues(catalogWithClass7, 'admin');
  values.targetClassId = class7.id;
  values.prevExamGpa = '4.75';

  const payload = toAdminCreateStudentPayload(values, catalogWithClass7);

  assert.equal(payload.previousGpa, 4.75);
  assert.equal(payload.prevExamGpa, 4.75);
});
