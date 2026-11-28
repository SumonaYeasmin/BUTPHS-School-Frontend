import { ButphsActivityDetailView } from '@/src/views/public/ButphsShowcasePages';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ButphsActivityDetailView slug={slug} />;
}
