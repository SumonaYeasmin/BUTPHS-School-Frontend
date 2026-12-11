"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  FormField,
  Modal,
  Select,
} from "@/src/components/ui/primitives";
import { RelationshipType } from "@/src/types/enums";
import {
  useUpdateParentLinkMutation,
  type ParentChildLink,
} from "../api/parents.api";

function relationLabel(value: string) {
  if (value === RelationshipType.FATHER) return "পিতা";
  if (value === RelationshipType.MOTHER) return "মাতা";
  if (value === RelationshipType.GUARDIAN) return "অভিভাবক";
  return "অন্যান্য";
}

function errorMessage(err: unknown, fallback: string) {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || fallback;
}

export function ParentLinkEditModal({
  link,
  parentName,
  onClose,
}: {
  link: ParentChildLink | null;
  parentName: string;
  onClose: () => void;
}) {
  const [updateLink, { isLoading: saving }] = useUpdateParentLinkMutation();
  const [form, setForm] = useState({
    relationship: RelationshipType.FATHER as string,
    isPrimary: false,
    isEmergencyContact: false,
  });
  const [loaded, setLoaded] = useState<string | null>(null);
  const [confirmPrimary, setConfirmPrimary] = useState(false);

  if (!link && loaded) setLoaded(null);
  if (link && link.mappingId !== loaded) {
    setLoaded(link.mappingId);
    setConfirmPrimary(false);
    setForm({
      relationship: link.relationship,
      isPrimary: link.isPrimary,
      isEmergencyContact: link.isEmergencyContact,
    });
  }

  const close = () => {
    setConfirmPrimary(false);
    onClose();
  };

  const persist = async () => {
    if (!link) return;
    try {
      await updateLink({
        id: link.mappingId,
        relationship: form.relationship as RelationshipType,
        isPrimary: form.isPrimary,
        isEmergencyContact: form.isEmergencyContact,
      }).unwrap();
      toast.success("সংযোগ হালনাগাদ হয়েছে।");
      close();
    } catch (err) {
      toast.error(errorMessage(err, "হালনাগাদ হয়নি।"));
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!link) return;
    if (form.isPrimary && !link.isPrimary && link.currentPrimaryParent) {
      setConfirmPrimary(true);
      return;
    }
    await persist();
  };

  return (
    <Modal
      open={Boolean(link)}
      onClose={close}
      title={
        confirmPrimary ? "প্রাথমিক অভিভাবক পরিবর্তন নিশ্চিত করুন" : "সংযোগ সম্পাদনা"
      }
      maxWidth="max-w-lg"
    >
      {link &&
        (confirmPrimary && link.currentPrimaryParent ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="min-w-0 space-y-3">
                  <p className="text-sm leading-relaxed text-foreground">
                    এই শিক্ষার্থীর একজন প্রাথমিক অভিভাবক ইতিমধ্যে আছেন। তাঁকে সরিয়ে
                    নতুন অভিভাবককে প্রাথমিক হিসেবে সেট করবেন?
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="min-w-0 rounded-lg border border-border bg-background p-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        {"বর্তমান প্রাথমিক অভিভাবক"}
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-foreground">
                        {link.currentPrimaryParent.nameBn ||
                          link.currentPrimaryParent.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {relationLabel(link.currentPrimaryParent.relationship)}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-lg border border-primary/25 bg-primary/5 p-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        {"নতুন প্রাথমিক অভিভাবক"}
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-foreground">
                        {parentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {relationLabel(form.relationship)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmPrimary(false)}
                disabled={saving}
              >
                {"ফিরে যান"}
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={persist}
                disabled={saving}
              >
                {saving ? "পরিবর্তন হচ্ছে..." : "হ্যাঁ, পরিবর্তন করুন"}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <FormField label={"সম্পর্ক"}>
              <Select
                value={form.relationship}
                onChange={(event) =>
                  setForm({ ...form, relationship: event.target.value })
                }
              >
                <option value={RelationshipType.FATHER}>{"পিতা"}</option>
                <option value={RelationshipType.MOTHER}>{"মাতা"}</option>
                <option value={RelationshipType.GUARDIAN}>{"অভিভাবক"}</option>
                <option value={RelationshipType.OTHER}>{"অন্যান্য"}</option>
              </Select>
            </FormField>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <input
                type="checkbox"
                checked={form.isPrimary}
                onChange={(event) =>
                  setForm({ ...form, isPrimary: event.target.checked })
                }
              />
              {"প্রাথমিক অভিভাবক"}
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <input
                type="checkbox"
                checked={form.isEmergencyContact}
                onChange={(event) =>
                  setForm({ ...form, isEmergencyContact: event.target.checked })
                }
              />
              {"জরুরি যোগাযোগ"}
            </label>
            <p className="-mt-2 text-xs text-muted-foreground">
              {"একাধিক অভিভাবককে জরুরি যোগাযোগ হিসেবে রাখা যাবে।"}
            </p>
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/25 bg-blue-500/5 p-3">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {"SMS প্রাপক"}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {
                    "শুধু প্রাথমিক অভিভাবক SMS পাবেন। প্রাথমিক অভিভাবক পরিবর্তন হলে SMS প্রাপকও স্বয়ংক্রিয়ভাবে পরিবর্তিত হবে।"
                  }
                </p>
              </div>
              <span
                className={`ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-semibold ${
                  form.isPrimary ? "text-emerald-700" : "text-muted-foreground"
                }`}
              >
                {form.isPrimary && <CheckCircle2 className="h-4 w-4" />}
                {form.isPrimary ? "SMS যাবে" : "SMS যাবে না"}
              </span>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={close}>
                {"বাতিল"}
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ"}
              </Button>
            </div>
          </form>
        ))}
    </Modal>
  );
}
