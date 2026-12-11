'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button, Modal } from '@/src/components/ui/primitives';
import {
  type AdmissionCatalogData,
  type AdminAdmissionResult,
} from '@/src/features/admission';
import { formatNumber } from '@/src/lib/formatters';

export function AdmissionConfirmationView({
  db,
  result,
  onClose,
}: {
  db: AdmissionCatalogData;
  result: AdminAdmissionResult | null;
  onClose: () => void;
}) {
  if (!result) return null;

  const { student, enrollment, formValues } = result;
  const enrolledAny = enrollment as unknown as {
    schoolClass?: { name: string; nameBn?: string };
    section?: { name: string };
  };
  const cls =
    db.classes.find((c) => c.id === enrollment.classId) ??
    enrolledAny.schoolClass;
  const sec =
    db.sections.find((s) => s.id === enrollment.sectionId) ??
    enrolledAny.section;

  const studentName =
    student.nameBn || student.nameEn || formValues.studentNameBn || 'শিক্ষার্থী';
  const classLabel = cls ? cls.nameBn || cls.name : '';
  const sectionLabel = sec?.name ? ` (${sec.name})` : '';

  return (
    <Modal
      open={Boolean(result)}
      onClose={onClose}
      title="শিক্ষার্থী ভর্তি সম্পন্ন হয়েছে"
      size="sm"
    >
      <div className="space-y-5">
        <div className="flex flex-col items-center text-center gap-3 pt-1">
          <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-foreground">{studentName}</p>
            <p className="text-sm text-muted-foreground">
              নতুন শিক্ষার্থী হিসেবে সফলভাবে নিবন্ধিত হয়েছেন।
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5 space-y-2 text-sm tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">শিক্ষার্থী আইডি</span>
            <span className="font-mono font-semibold text-foreground">
              {student.studentId}
            </span>
          </div>
          {classLabel && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">শ্রেণি ও শাখা</span>
              <span className="font-semibold text-foreground">
                {`${classLabel}${sectionLabel}`}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">রোল নম্বর</span>
            <span className="font-mono font-semibold text-foreground">
              {formatNumber(enrollment.roll, 'bn')}
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="primary" size="sm" onClick={onClose}>
            {'ঠিক আছে'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
