import assert from "node:assert/strict";
import test from "node:test";
import { loginSchema } from "@/src/features/auth/schemas";
import { admissionApplicationSchema } from "@/src/features/admission/schemas";
import { examCreateSchema } from "@/src/features/examinations/schemas";
import {
  formatStaffAddress,
  isValidAddressFormat,
  isValidQualificationFormat,
  joinStaffAddress,
  splitStaffAddress,
  staffCreateSchema,
  staffEditSchema,
} from "@/src/features/staff/schemas";
import {
  getClassAdmissionRules,
  shouldShowBoardRegistration,
} from "@/src/features/admission/rules";
import {
  EmploymentType,
  ExamType,
  Gender,
  Religion,
  StaffStatus,
  StaffType,
} from "@/src/types/enums";

test("Feature runtime validation schemas", async (t) => {
  await t.test("board registration fields are visible for classes 6–10", () => {
    for (let numericClass = 6; numericClass <= 10; numericClass += 1) {
      assert.equal(shouldShowBoardRegistration(numericClass, "NEW"), true);
      assert.equal(shouldShowBoardRegistration(numericClass, "TRANSFER"), true);
      assert.equal(
        shouldShowBoardRegistration(numericClass, "READMISSION"),
        true,
      );
    }
    assert.equal(getClassAdmissionRules(6).showBoardRegistration, true);
    assert.equal(getClassAdmissionRules(7).showBoardRegistration, true);
    assert.equal(getClassAdmissionRules(8).showBoardRegistration, true);
    assert.equal(getClassAdmissionRules(9).showBoardRegistration, true);
    assert.equal(getClassAdmissionRules(10).requiresBoardRegistration, true);
  });

  await t.test(
    "loginSchema validates email/phone and password constraints",
    () => {
      const valid = loginSchema.safeParse({
        identifier: "admin@butphs.edu.bd",
        password: "password123",
        rememberMe: true,
      });
      assert.equal(valid.success, true);

      const invalid = loginSchema.safeParse({
        identifier: "ab",
        password: "123",
      });
      assert.equal(invalid.success, false);
      if (!invalid.success) {
        assert.ok(invalid.error.issues.length >= 2);
      }
    },
  );

  await t.test(
    "admissionApplicationSchema validates BD phone and 17-digit birth certificate",
    () => {
      const valid = admissionApplicationSchema.safeParse({
        studentNameBn: "তানভীর আহমেদ",
        studentNameEn: "Tanvir Ahmed",
        fatherNameBn: "মোঃ আবুল কালাম",
        fatherNameEn: "Md. Abul Kalam",
        fatherOccupation: "ব্যবসা",
        fatherNid: "1980123456789",
        motherNameBn: "মোসাঃ সালেহা বেগম",
        motherNameEn: "Mst. Saleha Begum",
        motherOccupation: "গৃহিণী",
        motherNid: "1985123456789",
        guardianPhone: "01711000010",
        presentAddress: "উপসী, নড়িয়া, শরীয়তপুর",
        permanentAddress: "উপসী, নড়িয়া, শরীয়তপুর",
        dateOfBirth: "2010-05-15",
        gender: Gender.MALE,
        birthCertificateNo: "20101234567890123", // exactly 17 digits
        religion: Religion.ISLAM,
        isReadmission: false,
        targetClassId: "cls-10",
        declarationAccepted: true,
      });
      assert.equal(valid.success, true);

      const invalidPhone = admissionApplicationSchema.safeParse({
        studentNameBn: "তানভীর আহমেদ",
        studentNameEn: "Tanvir Ahmed",
        fatherNameBn: "মোঃ আবুল কালাম",
        fatherNameEn: "Md. Abul Kalam",
        fatherOccupation: "ব্যবসা",
        fatherNid: "1980123456789",
        motherNameBn: "মোসাঃ সালেহা বেগম",
        motherNameEn: "Mst. Saleha Begum",
        motherOccupation: "গৃহিণী",
        motherNid: "1985123456789",
        guardianPhone: "12345", // invalid
        presentAddress: "উপসী, নড়িয়া, শরীয়তপুর",
        permanentAddress: "উপসী, নড়িয়া, শরীয়তপুর",
        dateOfBirth: "2010-05-15",
        gender: Gender.MALE,
        birthCertificateNo: "123", // invalid
        religion: Religion.ISLAM,
        isReadmission: false,
        targetClassId: "cls-10",
        declarationAccepted: false,
      });
      assert.equal(invalidPhone.success, false);
    },
  );

  await t.test(
    "examCreateSchema validates required examination scheduling parameters",
    () => {
      const valid = examCreateSchema.safeParse({
        academicYearId: "ay-2026",
        classIds: ["cls-10"],
        gradingScaleId: "gs-nctb-5",
        name: "বার্ষিক পরীক্ষা ২০২৬",
        examType: ExamType.ANNUAL,
        startDate: "2026-11-20",
        endDate: "2026-12-05",
        allowCombinedPass: true,
      });
      assert.equal(valid.success, true);
    },
  );

  await t.test(
    "staff forms require only the seven specified staff details",
    () => {
      const addressParts = {
        village: "উপসী",
        postOffice: "বিঝারী",
        upazila: "নড়িয়া",
        district: "শরীয়তপুর",
      };
      const joinedAddress = joinStaffAddress(addressParts);
      assert.deepEqual(splitStaffAddress(joinedAddress), addressParts);
      assert.equal(formatStaffAddress("উপসী, , নড়িয়া, "), "উপসী, নড়িয়া");

      const emptySubmit = staffCreateSchema.safeParse({
        name: "",
        designation: "",
        qualification: "",
        departmentId: "",
        joiningDate: "",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(emptySubmit.success, false);
      if (!emptySubmit.success) {
        const invalidFields = new Set(
          emptySubmit.error.issues.map((i) => String(i.path[0])),
        );
        for (const field of [
          "name",
          "designation",
          "staffType",
          "departmentId",
          "qualification",
          "employmentType",
          "phone",
        ]) {
          assert.equal(
            invalidFields.has(field),
            true,
            `Expected required error on ${field}`,
          );
        }
        for (const field of [
          "joiningDate",
          "nid",
          "gender",
          "religion",
          "dateOfBirth",
          "fatherName",
          "motherName",
          "presentAddress",
          "permanentAddress",
        ]) {
          assert.equal(
            invalidFields.has(field),
            false,
            `Expected ${field} to be optional`,
          );
        }
      }

      const requiredOnly = staffCreateSchema.safeParse({
        name: "মো. রফিকুল ইসলাম",
        designation: "সহকারী শিক্ষক",
        qualification: "M.Sc, B.Ed",
        staffType: StaffType.TEACHER,
        departmentId: "dept-1",
        employmentType: EmploymentType.PERMANENT,
        phone: "01711111101",
        joiningDate: "",
        leavingDate: "",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(requiredOnly.success, true);

      const completeValid = staffCreateSchema.safeParse({
        name: "মো. রফিকুল ইসলাম",
        designation: "সহকারী শিক্ষক",
        qualification: "M.Sc, B.Ed",
        staffType: StaffType.TEACHER,
        departmentId: "dept-1",
        employmentType: EmploymentType.PERMANENT,
        joiningDate: "2024-01-01",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "01711111101",
        email: "",
        emergencyContact: "",
        nid: "19881234567890123",
        gender: Gender.MALE,
        religion: Religion.ISLAM,
        bloodGroup: "",
        dateOfBirth: "1988-06-15",
        fatherName: "মো. আব্দুল করিম",
        motherName: "মোসা. রহিমা বেগম",
        presentAddress: "উপসী, বিঝারী, নড়িয়া, শরীয়তপুর",
        permanentAddress: "উপসী, বিঝারী, নড়িয়া, শরীয়তপুর",
      });
      assert.equal(completeValid.success, true);

      assert.equal(isValidQualificationFormat("M.Sc, B.Ed"), true);
      assert.equal(isValidQualificationFormat("B.A B.ed"), true);
      assert.equal(isValidQualificationFormat("HSC"), true);
      assert.equal(isValidQualificationFormat("স্নাতক, বি.এড"), true);
      assert.equal(isValidQualificationFormat("স্নাতকোত্তর (বাংলা), বি.এড"), true);
      assert.equal(isValidQualificationFormat("MBA"), true);
      assert.equal(isValidQualificationFormat("BBA"), true);
      assert.equal(isValidQualificationFormat(""), false);
      assert.equal(isValidQualificationFormat("A"), false);
      assert.equal(isValidQualificationFormat("12345"), false);
      assert.equal(isValidQualificationFormat("---"), false);

      assert.equal(isValidAddressFormat("উপসী, বিঝারী, নড়িয়া, শরীয়তপুর"), true);
      assert.equal(isValidAddressFormat("উপসী, নড়িয়া, শরীয়তপুর"), false);
      assert.equal(isValidAddressFormat("ঢাকা"), false);

      const legacyEditMissingDept = staffEditSchema.safeParse({
        name: "Sujan Das",
        designation: "Assistant Teacher",
        qualification: "",
        staffType: StaffType.TEACHER,
        departmentId: "",
        employmentType: EmploymentType.PERMANENT,
        joiningDate: "",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "01711111101",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(legacyEditMissingDept.success, false);

      const legacyEdit = staffEditSchema.safeParse({
        name: "Sujan Das",
        designation: "Assistant Teacher",
        qualification: "HSC",
        staffType: StaffType.TEACHER,
        departmentId: "dept-1",
        employmentType: EmploymentType.PERMANENT,
        joiningDate: "",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "01711111101",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(legacyEdit.success, true);
      assert.equal(
        staffEditSchema.safeParse({
          name: "Sujan Das",
          designation: "Assistant Teacher",
          qualification: "",
          staffType: StaffType.TEACHER,
          departmentId: "dept-1",
          employmentType: EmploymentType.PERMANENT,
          phone: "01711111101",
        }).success,
        false,
      );

      const withOrgLinks = staffEditSchema.safeParse({
        name: "Sujan Das",
        designation: "Assistant Teacher",
        qualification: "M.Sc, B.Ed",
        staffType: StaffType.TEACHER,
        departmentId: "dept-1",
        staffStructureId: "struct-1",
        displayOrder: "3",
        employmentType: EmploymentType.PERMANENT,
        joiningDate: "",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "01711111101",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(withOrgLinks.success, true);

      const badDisplayOrder = staffEditSchema.safeParse({
        name: "Sujan Das",
        designation: "Assistant Teacher",
        qualification: "HSC",
        staffType: StaffType.TEACHER,
        departmentId: "dept-1",
        displayOrder: "-2",
        employmentType: EmploymentType.PERMANENT,
        joiningDate: "",
        status: StaffStatus.ACTIVE,
        leavingDate: "",
        phone: "",
        email: "",
        emergencyContact: "",
        nid: "",
        gender: "",
        religion: "",
        bloodGroup: "",
        dateOfBirth: "",
        fatherName: "",
        motherName: "",
        presentAddress: "",
        permanentAddress: "",
      });
      assert.equal(badDisplayOrder.success, false);
    },
  );
});
