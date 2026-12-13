'use client';

import React, { useMemo, useState } from 'react';
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  useCreateSectionMutation,
  useDeleteSectionMutation,
  useGetAcademicGroupsQuery,
  useGetClassTeachersQuery,
  useGetSchoolClassesQuery,
  useGetSectionsQuery,
  useReorderSectionsMutation,
  useUpdateSectionMutation,
} from '@/src/services/academic';
import { useAppSelector } from '@/src/store/hooks';
import { Button, Card, FormField, Input, Modal, Switch } from '@/src/components/ui';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import type { SchoolClass, Section } from '@/src/types/entities';
import { errorMessage } from './shared';
import { sectionSchema, type SectionFormValues } from '../academic.schema';

const isUuid = (id?: string | null) =>
  Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));

const defaultSectionValues: SectionFormValues = {
  classId: '',
  name: '',
  isActive: true,
};

export function ClassesPanel() {
  const selectedYearId = useAppSelector((state) => state.ui.selectedAcademicYearId);

  const { data: realClasses, isLoading: loadingClasses } = useGetSchoolClassesQuery();
  const { data: realSections } = useGetSectionsQuery();
  const { data: realGroups } = useGetAcademicGroupsQuery();
  const { data: realClassTeachers } = useGetClassTeachersQuery(
    isUuid(selectedYearId) ? { academicYearId: selectedYearId! } : undefined,
    { skip: !isUuid(selectedYearId) },
  );

  const classList = useMemo(() => {
    const raw = realClasses ?? [];
    const secondary = raw.filter((c) => c.numericValue >= 6 && c.numericValue <= 10);
    const list = secondary.length > 0 ? secondary : raw;
    return [...list].sort((a, b) => a.numericValue - b.numericValue);
  }, [realClasses]);

  const groupList = useMemo(() => {
    return (realGroups ?? []).filter((g) => g.isActive);
  }, [realGroups]);

  const [createSection, { isLoading: creatingSection }] = useCreateSectionMutation();
  const [updateSection, { isLoading: updatingSection }] = useUpdateSectionMutation();
  const [deleteSection, { isLoading: deletingSection }] = useDeleteSectionMutation();
  const [reorderSections] = useReorderSectionsMutation();

  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [targetClass, setTargetClass] = useState<SchoolClass | null>(null);
  const [deletingSectionTarget, setDeletingSectionTarget] = useState<{
    schoolClass: SchoolClass;
    section: Section;
  } | null>(null);

  const [dragState, setDragState] = useState<{
    classId: string;
    sectionId: string;
  } | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);
  const [optimisticOrderByClass, setOptimisticOrderByClass] = useState<
    Record<string, string[]>
  >({});

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: defaultSectionValues,
  });

  const isSectionActive = watch('isActive');
  const savingSection = creatingSection || updatingSection;

  const openAddSection = (schoolClass: SchoolClass) => {
    setEditingSection(null);
    setTargetClass(schoolClass);
    reset({
      classId: schoolClass.id,
      name: '',
      isActive: true,
    });
    setSectionModalOpen(true);
  };

  const openEditSection = (schoolClass: SchoolClass, section: Section) => {
    setEditingSection(section);
    setTargetClass(schoolClass);
    reset({
      classId: section.classId || schoolClass.id,
      name: section.name,
      isActive: section.isActive,
    });
    setSectionModalOpen(true);
  };

  const closeSectionModal = () => {
    setEditingSection(null);
    setTargetClass(null);
    reset(defaultSectionValues);
    setSectionModalOpen(false);
  };

  const onSubmitSection = async (values: SectionFormValues) => {
    const trimmedName = values.name.trim();
    try {
      if (editingSection) {
        await updateSection({
          id: editingSection.id,
          name: trimmedName,
          isActive: values.isActive,
        }).unwrap();
        toast.success('শাখা সফলভাবে আপডেট হয়েছে।');
      } else {
        await createSection({
          classId: values.classId,
          name: trimmedName,
          isActive: values.isActive,
        }).unwrap();
        toast.success('নতুন শাখা সফলভাবে যুক্ত হয়েছে।');
      }
      closeSectionModal();
    } catch (err) {
      toast.error(
        errorMessage(
          err,
          editingSection ? 'শাখা আপডেট করা যায়নি।' : 'শাখা তৈরি করা যায়নি।',
        ),
      );
    }
  };

  const confirmDeleteSection = async () => {
    if (!deletingSectionTarget) return;
    try {
      await deleteSection(deletingSectionTarget.section.id).unwrap();
      toast.success('শাখা সফলভাবে মুছে ফেলা হয়েছে।');
      setDeletingSectionTarget(null);
    } catch (err) {
      toast.error(errorMessage(err, 'শাখাটি মুছে ফেলা যায়নি।'));
    }
  };

  const handleDropSection = async (
    schoolClass: SchoolClass,
    orderedSections: Section[],
    targetSectionId: string,
  ) => {
    if (!dragState || dragState.classId !== schoolClass.id) {
      setDragState(null);
      setDragOverSectionId(null);
      return;
    }

    const fromIndex = orderedSections.findIndex((s) => s.id === dragState.sectionId);
    const toIndex = orderedSections.findIndex((s) => s.id === targetSectionId);

    setDragState(null);
    setDragOverSectionId(null);

    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
      return;
    }

    const nextList = [...orderedSections];
    const [moved] = nextList.splice(fromIndex, 1);
    nextList.splice(toIndex, 0, moved);
    const nextIds = nextList.map((s) => s.id);

    setOptimisticOrderByClass((prev) => ({
      ...prev,
      [schoolClass.id]: nextIds,
    }));

    try {
      await reorderSections({
        classId: schoolClass.id,
        sectionIds: nextIds,
      }).unwrap();
      toast.success('শাখার ক্রম সংরক্ষণ হয়েছে।');
    } catch (err) {
      setOptimisticOrderByClass((prev) => {
        const copy = { ...prev };
        delete copy[schoolClass.id];
        return copy;
      });
      toast.error(errorMessage(err, 'শাখার ক্রম সংরক্ষণ করা যায়নি।'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loadingClasses && classList.length === 0 ? (
          <div className="col-span-full text-center py-8 text-base text-muted-foreground">
            {'শ্রেণির তালিকা লোড হচ্ছে...'}
          </div>
        ) : (
          classList.map((schoolClass) => {
            const rawSections =
              schoolClass.sections && schoolClass.sections.length > 0
                ? schoolClass.sections
                : (realSections ?? []).filter((section) => section.classId === schoolClass.id);

            const sortedSections = [...rawSections].sort((a, b) => {
              const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
              if (orderDiff !== 0) return orderDiff;
              return a.name.localeCompare(b.name, 'bn');
            });

            const optimisticIds = optimisticOrderByClass[schoolClass.id];
            const sections = optimisticIds
              ? [...sortedSections].sort((a, b) => {
                  const idxA = optimisticIds.indexOf(a.id);
                  const idxB = optimisticIds.indexOf(b.id);
                  if (idxA === -1 && idxB === -1) return 0;
                  if (idxA === -1) return 1;
                  if (idxB === -1) return -1;
                  return idxA - idxB;
                })
              : sortedSections;

            const displayName = schoolClass.nameBn || schoolClass.name;
            const secondaryName =
              schoolClass.nameBn && schoolClass.nameBn !== displayName
                ? ` (${schoolClass.nameBn})`
                : schoolClass.name !== displayName
                  ? ` (${schoolClass.name})`
                  : '';

            const isSeniorClass = schoolClass.numericValue >= 9;

            return (
              <Card key={schoolClass.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-primary">
                      {displayName}
                      {secondaryName && (
                        <span className="text-sm font-normal text-muted-foreground ml-1">
                          {secondaryName}
                        </span>
                      )}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <StatusBadge
                        value={schoolClass.isActive ? 'ACTIVE' : 'INACTIVE'}
                        customLabel={
                          schoolClass.isActive ? 'সক্রিয়' : 'বন্ধ'
                        }
                        customTone={schoolClass.isActive ? 'success' : 'neutral'}
                      />
                      {schoolClass._count?.enrollments !== undefined && (
                        <span>
                          · {schoolClass._count.enrollments} {'শিক্ষার্থী'}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openAddSection(schoolClass)}
                  >
                    <Plus className="w-4 h-4" />
                    {'শাখা যোগ'}
                  </Button>
                </div>

                {isSeniorClass && groupList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-sm font-medium text-muted-foreground mr-1">
                      {'বিভাগ:'}
                    </span>
                    {groupList.map((group) => (
                      <span
                        key={group.id}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary"
                      >
                        {(group.nameBn || group.name).normalize('NFC')}
                      </span>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-border/40">
                  <div className="text-sm font-semibold text-muted-foreground">
                    {'শাখা সমূহ'} ({sections.length})
                  </div>
                  {sections.length === 0 ? (
                    <p className="text-muted-foreground text-base">{'এখনো কোনো শাখা নেই।'}</p>
                  ) : (
                    <div className="space-y-1.5">
                      {sections.map((section) => {
                        const realCt = realClassTeachers?.find(
                          (ct) => ct.sectionId === section.id,
                        );
                        const teacherName = realCt?.staff?.name ?? '—';
                        const isDragging =
                          dragState?.classId === schoolClass.id &&
                          dragState.sectionId === section.id;
                        const isDragOver =
                          dragState?.classId === schoolClass.id &&
                          dragOverSectionId === section.id &&
                          dragState.sectionId !== section.id;

                        return (
                          <div
                            key={section.id}
                            draggable
                            onDragStart={(e) => {
                              setDragState({
                                classId: schoolClass.id,
                                sectionId: section.id,
                              });
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', section.id);
                            }}
                            onDragOver={(e) => {
                              if (dragState?.classId !== schoolClass.id) return;
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              if (dragOverSectionId !== section.id) {
                                setDragOverSectionId(section.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverSectionId === section.id) {
                                setDragOverSectionId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              void handleDropSection(schoolClass, sections, section.id);
                            }}
                            onDragEnd={() => {
                              setDragState(null);
                              setDragOverSectionId(null);
                            }}
                            className={`flex justify-between items-center gap-2 p-2.5 bg-surface-muted/50 rounded-lg text-base transition-all ${
                              isDragging ? 'opacity-50 ring-1 ring-primary/40' : ''
                            } ${
                              isDragOver
                                ? 'ring-2 ring-primary bg-primary/5'
                                : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                                title={'টেনে ক্রম পরিবর্তন করুন'}
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <span className="font-medium text-foreground">
                                {'শাখা'} {section.name}
                              </span>
                              {!section.isActive && (
                                <span className="text-sm text-muted-foreground">
                                  {' (বন্ধ)'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm text-muted-foreground truncate max-w-[160px] mr-1">
                                {teacherName}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditSection(schoolClass, section)}
                                className="p-1.5 rounded hover:bg-surface text-muted-foreground hover:text-foreground transition-colors"
                                title={'সম্পাদনা'}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeletingSectionTarget({ schoolClass, section })
                                }
                                className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                title={'মুছে ফেলুন'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>

      <Modal
        open={sectionModalOpen}
        onClose={closeSectionModal}
        title={
          editingSection
            ? `${targetClass ? (targetClass.nameBn || targetClass.name) + ' · ' : ''}${'শাখা সম্পাদনা'}`
            : `${targetClass ? (targetClass.nameBn || targetClass.name) + ' · ' : ''}${'নতুন শাখা তৈরি'}`
        }
        description={
          'একই শ্রেণিতে শাখার নাম আলাদা হতে হবে (যেমন: ক, খ, গ)।'
        }
        size="sm"
      >
        <form onSubmit={handleSubmit(onSubmitSection)} className="space-y-4">
          <input type="hidden" {...register('classId')} />

          <FormField
            label={'শাখার নাম'}
            required
            error={errors.name?.message}
          >
            <Input
              {...register('name')}
              placeholder={'যেমন: ক, খ, গ'}
            />
          </FormField>

          <div className="pt-1">
            <Switch
              checked={isSectionActive}
              onChange={(val) => setValue('isActive', val)}
              label={'সক্রিয়'}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={closeSectionModal}>
              {'বাতিল'}
            </Button>
            <Button type="submit" variant="primary" disabled={savingSection}>
              {savingSection
                ? editingSection
                  ? 'আপডেট হচ্ছে...'
                  : 'সংরক্ষণ হচ্ছে...'
                : editingSection
                  ? 'হালনাগাদ করুন'
                  : 'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={Boolean(deletingSectionTarget)}
        onClose={() => !deletingSection && setDeletingSectionTarget(null)}
        title={'শাখা মুছে ফেলুন'}
        description={'এই কাজটি সম্পন্ন হলে শাখাটি স্থায়ীভাবে মুছে যাবে।'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-base text-foreground">
            {deletingSectionTarget
              ? `আপনি কি নিশ্চিত যে "${
                  deletingSectionTarget.schoolClass.nameBn ||
                  deletingSectionTarget.schoolClass.name
                }"-এর "শাখা ${deletingSectionTarget.section.name}" মুছে ফেলতে চান?`
              : ''}
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={deletingSection}
              onClick={() => setDeletingSectionTarget(null)}
            >
              {'বাতিল'}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingSection}
              onClick={confirmDeleteSection}
            >
              {deletingSection ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
