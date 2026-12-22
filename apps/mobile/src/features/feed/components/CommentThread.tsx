import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { COMMENT_LIMITS, type Comment } from '@supporters/shared';
import { Button } from '@supporters/ui-native/components/button';
import { Text } from '@supporters/ui-native/components/text';
import { useComments } from '../hooks';
import { CommentItem } from './CommentItem';

interface CommentThreadProps {
  postId: string;
  comment: Comment;
  depth?: number;
  expandedIds: ReadonlySet<string>;
  onToggleExpand: (commentId: string) => void;
  canDelete: (comment: Comment) => boolean;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
}

/** A comment and its nested reply threads, loaded lazily on expand. */
export function CommentThread({
  postId,
  comment,
  depth = 0,
  expandedIds,
  onToggleExpand,
  canDelete,
  onReply,
  onDelete,
}: CommentThreadProps) {
  const showReplies = expandedIds.has(comment.id);
  const replies = useComments(postId, comment.id, showReplies);
  const items = replies.data?.pages.flatMap((page) => page.data) ?? [];
  // Replies come newest first from the API; read them oldest first under the comment.
  const ordered = [...items].reverse();
  const indentClass = depth === 0 ? 'ml-4' : depth < 3 ? 'ml-3' : 'ml-1.5';

  return (
    <View className={depth === 0 ? 'mb-3' : ''}>
      <CommentItem
        comment={comment}
        depth={depth}
        canReply={depth < COMMENT_LIMITS.maxDepth}
        canDelete={canDelete(comment)}
        onReply={onReply}
        onDelete={onDelete}
      />
      {comment.replyCount > 0 ? (
        <View className={indentClass}>
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onPress={() => onToggleExpand(comment.id)}
            accessibilityLabel={
              showReplies
                ? `Hide replies to ${comment.author.name}`
                : `View ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`
            }
          >
            <Text className="text-primary text-xs">
              {showReplies
                ? 'Hide replies'
                : `View ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`}
            </Text>
          </Button>
          {showReplies ? (
            <View className="border-border mt-1 gap-2 border-l-2 pl-3">
              {replies.isPending ? <ActivityIndicator /> : null}
              {replies.hasNextPage ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  onPress={() => replies.fetchNextPage()}
                  disabled={replies.isFetchingNextPage}
                >
                  <Text className="text-primary text-xs">Show older replies</Text>
                </Button>
              ) : null}
              {ordered.map((reply) => (
                <CommentThread
                  key={reply.id}
                  postId={postId}
                  comment={reply}
                  depth={depth + 1}
                  expandedIds={expandedIds}
                  onToggleExpand={onToggleExpand}
                  canDelete={canDelete}
                  onReply={onReply}
                  onDelete={onDelete}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
