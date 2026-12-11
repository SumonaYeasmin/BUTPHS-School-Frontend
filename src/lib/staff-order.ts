/**
 * Hierarchical staff ordering, matching the backend's STAFF_RANK_ORDER_BY
 * (backend/src/modules/staff/staff-member/staff-order.ts): type (teacher →
 * officer → employee), then post from highest to lowest (designationRank, set by
 * the backend from the designation), then seniority (earliest joining first),
 * then name.
 */
const STAFF_TYPE_ORDER: Record<string, number> = {
  TEACHER: 0,
  OFFICER: 1,
  EMPLOYEE: 2,
};

const UNRANKED = 999;

export interface RankedStaffLike {
  staffType: string;
  designationRank?: number | null;
  joiningDate?: string | null;
  name: string;
}

export function compareStaffByRank(a: RankedStaffLike, b: RankedStaffLike): number {
  const typeDiff =
    (STAFF_TYPE_ORDER[a.staffType] ?? 99) - (STAFF_TYPE_ORDER[b.staffType] ?? 99);
  if (typeDiff !== 0) return typeDiff;

  const rankDiff = (a.designationRank ?? UNRANKED) - (b.designationRank ?? UNRANKED);
  if (rankDiff !== 0) return rankDiff;

  const aJoined = a.joiningDate ? Date.parse(a.joiningDate) : Number.POSITIVE_INFINITY;
  const bJoined = b.joiningDate ? Date.parse(b.joiningDate) : Number.POSITIVE_INFINITY;
  if (aJoined !== bJoined) return aJoined < bJoined ? -1 : 1;

  return a.name.localeCompare(b.name);
}
