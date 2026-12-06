import { PublicClassAdmissionPage } from '@/src/features/admission';

export default async function Page({
  params,
}: {
  params: Promise<{ classKey: string }>;
}) {
  const { classKey } = await params;
  return <PublicClassAdmissionPage classKey={classKey} />;
}
