'use client';

import type { Post, PostStatus } from '@supporters/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@supporters/ui-web/components/alert-dialog';
import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import { cn } from '@supporters/ui-web/lib/utils';
import { useMutation } from '@tanstack/react-query';
import { Archive, ArchiveRestore, FileText, Pencil, Send, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { notify } from '@/lib/notify';
import { errorMessage } from '@/lib/api/errors';
import { deletePost, updatePost } from './hub-posts-api';
import { POST_TYPE_LABELS, formatPostTime, postPath } from './post-mappers';

const FILTERS: { label: string; status: PostStatus | null }[] = [
  { label: 'All', status: null },
  { label: 'Published', status: 'published' },
  { label: 'Drafts', status: 'draft' },
  { label: 'Archived', status: 'archived' },
];

const STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
};

/** The owner's posts with a status filter (in the URL) and per-post actions. */
export function HubPostList({ posts, hasMore }: { posts: Post[]; hasMore: boolean }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const filter = params.get('status');
  const shown = filter ? posts.filter((post) => post.status === filter) : posts;

  return (
    <div className="space-y-4">
      <nav
        aria-label="Post status"
        className="inline-flex flex-wrap gap-1 rounded-full bg-muted/60 p-1"
      >
        {FILTERS.map(({ label, status }) => (
          <Link
            key={label}
            href={status ? `${pathname}?status=${status}` : pathname}
            aria-current={status === filter ? 'page' : undefined}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
              status === filter
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {filter ? `No ${filter} posts.` : 'No posts yet.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map((post) => (
            <li key={post.id}>
              <HubPostRow post={post} />
            </li>
          ))}
        </ul>
      )}
      {hasMore && (
        <p className="text-caption text-muted-foreground">
          Showing the newest {posts.length}. Paging through the rest comes next.
        </p>
      )}
    </div>
  );
}

function HubPostRow({ post }: { post: Post }) {
  const router = useRouter();
  const change = useMutation({
    mutationFn: (status: PostStatus) => updatePost(post.id, { status }),
    onSuccess: () => router.refresh(),
    onError: (error) => notify(errorMessage(error), 'error'),
  });
  const remove = useMutation({
    mutationFn: () => deletePost(post.id),
    onSuccess: () => {
      notify('Post deleted.', 'success');
      router.refresh();
    },
    onError: (error) => notify(errorMessage(error), 'error'),
  });
  const cover = post.media[0];
  const title = post.body.split('\n')[0]?.trim() || `${POST_TYPE_LABELS[post.type]} post`;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 transition-colors hover:border-primary/25 hover:bg-primary-soft/15 sm:flex-row sm:items-center">
      <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/50">
        {cover?.kind === 'image' ? (
          <Image src={cover.url} alt="" fill className="object-cover" unoptimized />
        ) : (
          <FileText className="size-5 text-muted-foreground/60" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="line-clamp-1 text-sm font-semibold text-foreground">{title}</p>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge
            variant={post.status === 'published' ? 'default' : 'secondary'}
            className="rounded-full"
          >
            {STATUS_LABELS[post.status]}
          </Badge>
          <span>{POST_TYPE_LABELS[post.type]}</span>
          <span>
            {post.likeCount} likes · {post.commentCount} comments
          </span>
          {post.publishedAt && (
            <time dateTime={post.publishedAt}>{formatPostTime(post.publishedAt)}</time>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {post.status === 'published' && (
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link href={postPath(post.id)} aria-label={`View post: ${title}`}>
              View
            </Link>
          </Button>
        )}
        <Button asChild variant="ghost" size="sm" className="rounded-full">
          <Link href={`/business/posts/${post.id}/edit`} aria-label={`Edit post: ${title}`}>
            <Pencil aria-hidden />
            Edit
          </Link>
        </Button>
        {post.status === 'draft' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            disabled={change.isPending}
            onClick={() => change.mutate('published')}
          >
            <Send aria-hidden />
            Publish
          </Button>
        )}
        {post.status === 'published' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            disabled={change.isPending}
            onClick={() => change.mutate('archived')}
            aria-label={`Archive post: ${title}`}
          >
            <Archive aria-hidden />
            Archive
          </Button>
        )}
        {post.status === 'archived' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            disabled={change.isPending}
            onClick={() => change.mutate('published')}
          >
            <ArchiveRestore aria-hidden />
            Unarchive
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete post: ${title}`}
            >
              <Trash2 aria-hidden />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this post?</AlertDialogTitle>
              <AlertDialogDescription>
                It disappears from feeds and your page. Deleted posts still count toward the weekly
                limit.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                className="rounded-full"
                onClick={() => remove.mutate()}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
