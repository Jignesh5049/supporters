import { type PostType } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { ArrowLeft, FileText } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getMyPost,
  listMyPosts,
  listMyProducts,
  listMyServices,
  requireMyBusiness,
} from '@/dal/my-business';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness } from '@/features/business/hub-mappers';
import { type AttachableListing, PostForm } from './post-form';
import { EMPTY_POST_FORM, postToFormValues, toPostLimit } from './post-form-values';

/** The create and edit pages share this server shell: owner, listings to attach, plan usage. */
export async function PostFormPage({
  postId,
  path,
  initialType,
}: {
  postId: string | null;
  path: string;
  initialType?: PostType;
}) {
  const business = await requireMyBusiness(path);
  const [post, posts, products, services] = await Promise.all([
    postId ? getMyPost(postId) : null,
    listMyPosts(),
    listMyProducts(),
    listMyServices(),
  ]);
  if (postId && !post) notFound();

  const listings: AttachableListing[] = [
    ...products.data
      .filter((item) => item.status === 'published')
      .map((item) => ({ kind: 'product' as const, id: item.id, title: item.title })),
    ...services.data
      .filter((item) => item.status === 'published')
      .map((item) => ({ kind: 'service' as const, id: item.id, title: item.title })),
  ];

  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <FileText className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {post ? 'Edit post' : 'New post'}
            </h1>
            <p className="text-sm text-muted-foreground">
              Share updates, special offers or product news with buyers
            </p>
          </div>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="self-start rounded-full px-4 sm:self-auto"
        >
          <Link href="/business/posts">
            <ArrowLeft aria-hidden />
            Back to posts
          </Link>
        </Button>
      </header>
      <PostForm
        postId={post?.id ?? null}
        initialValues={
          post
            ? postToFormValues(post)
            : initialType
              ? { ...EMPTY_POST_FORM, type: initialType }
              : EMPTY_POST_FORM
        }
        listings={listings}
        limit={toPostLimit(posts.data, business.isPremium)}
      />
    </div>
  );
}
