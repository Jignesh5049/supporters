import type { Metadata } from 'next';
import { Suspense } from 'react';
import { postTypeSchema } from '@supporters/shared';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { PostFormPage } from '@/features/social/post-form-page';

export const metadata: Metadata = { title: 'New post', robots: { index: false } };

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const parsed = postTypeSchema.safeParse(type);
  const initialType = parsed.success ? parsed.data : undefined;

  return (
    <Suspense fallback={<PageSkeleton />}>
      <PostFormPage postId={null} path="/business/posts/new" initialType={initialType} />
    </Suspense>
  );
}
