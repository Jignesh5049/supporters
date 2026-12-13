import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useQuery } from '@tanstack/react-query';
import { Check, MessageCircle, Search, Send, Share2, type LucideIcon } from 'lucide-react-native';
import { MessageType } from '@supporters/shared';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Input } from '@supporters/ui-native/components/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@supporters/ui-native/components/sheet';
import { Text } from '@supporters/ui-native/components/text';
import { counterpart } from '../features/messages/chat-cache';
import { useDebouncedValue } from '../features/search/hooks';
import { chatApi, messageForError, searchApi } from '../lib/api';
import { SessionStatus, useSessionStore } from '../stores/session-store';
import { showToast } from '../stores/toast-store';
import { useUiStore } from '../stores/ui-store';

function ShareOption({
  icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-11 min-w-16 items-center gap-1.5 active:opacity-70"
    >
      <View className="bg-muted h-12 w-12 items-center justify-center rounded-full">
        <Icon as={icon} className="text-foreground size-5" />
      </View>
      <Text className="text-xs font-semibold">{label}</Text>
    </Pressable>
  );
}

interface RecipientRow {
  key: string;
  name: string;
  subtitle: string;
  conversationId?: string;
  businessId?: string;
}

export function ShareModal() {
  const shareModal = useUiStore((state) => state.shareModal);
  const closeShareModal = useUiStore((state) => state.closeShareModal);
  const isSignedIn = useSessionStore((state) => state.status === SessionStatus.SignedIn);

  const [queryText, setQueryText] = useState('');
  const debouncedQuery = useDebouncedValue(queryText.trim(), 250);
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [sentKeys, setSentKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setQueryText('');
    setSendingKey(null);
    setSentKeys(new Set());
  }, [shareModal]);

  const conversationsQuery = useQuery({
    queryKey: ['share', 'conversations'],
    queryFn: () => chatApi.conversations({ limit: 8 }),
    enabled: shareModal.isOpen && isSignedIn,
    staleTime: 15_000,
  });

  const businessSearchQuery = useQuery({
    queryKey: ['share', 'businesses', debouncedQuery],
    queryFn: () => searchApi.search({ q: debouncedQuery, type: 'business', sort: 'relevance' }),
    enabled: shareModal.isOpen && isSignedIn && debouncedQuery.length >= 2,
    staleTime: 30_000,
  });

  const handleNativeShare = async () => {
    closeShareModal();
    try {
      await Share.share({
        message: `${shareModal.title} - View on Supporters: ${shareModal.url}`,
        title: shareModal.title,
      });
    } catch {
      // Ignored
    }
  };

  const handleShareLinkOnly = async () => {
    try {
      await Share.share({
        message: shareModal.url,
        url: shareModal.url,
        title: shareModal.title,
      });
    } catch {
      // Ignored
    }
  };

  const recipients: RecipientRow[] = [];
  if (debouncedQuery.length >= 2) {
    for (const hit of (businessSearchQuery.data?.data ?? []).slice(0, 6)) {
      if (hit.type === 'business') {
        recipients.push({
          key: `biz:${hit.business.id}`,
          name: hit.business.name,
          subtitle: hit.business.city.name,
          businessId: hit.business.id,
        });
      }
    }
  } else {
    for (const conv of conversationsQuery.data?.data ?? []) {
      const peer = counterpart(conv);
      recipients.push({
        key: `conv:${conv.id}`,
        name: peer.name,
        subtitle: peer.subtitle,
        conversationId: conv.id,
      });
    }
  }

  const handleSendInApp = async (row: RecipientRow) => {
    // Each open gets a fresh store object, even when reopening the same item.
    const isCurrentSession = () => useUiStore.getState().shareModal === shareModal;
    if (!shareModal.isOpen || !isCurrentSession() || sendingKey || sentKeys.has(row.key)) return;
    setSendingKey(row.key);
    try {
      const conversationId =
        row.conversationId ?? (row.businessId ? (await chatApi.open(row.businessId)).id : null);
      if (!conversationId) return;
      await chatApi.send(conversationId, randomUUID(), {
        type: MessageType.Text,
        body: `${shareModal.title}\n${shareModal.url}`,
      });
      if (!isCurrentSession()) return;
      setSentKeys((prev) => new Set(prev).add(row.key));
      showToast(`Sent to ${row.name}`, 'success');
    } catch (error) {
      if (isCurrentSession()) showToast(messageForError(error), 'error');
    } finally {
      if (isCurrentSession()) setSendingKey(null);
    }
  };

  return (
    <Sheet open={shareModal.isOpen} onOpenChange={(open) => !open && closeShareModal()}>
      <SheetContent closeLabel="Close share sheet">
        <SheetHeader>
          <SheetTitle>Share</SheetTitle>
          <SheetDescription numberOfLines={1}>{shareModal.title}</SheetDescription>
        </SheetHeader>

        <View className="gap-4 py-2">
          <View className="border-border bg-muted/40 rounded-xl border px-3 py-2">
            <Text selectable numberOfLines={1} className="text-muted-foreground text-xs">
              {shareModal.url}
            </Text>
          </View>

          <View className="flex-row justify-around py-1">
            <ShareOption icon={MessageCircle} label="Share to Chat" onPress={handleNativeShare} />
            <ShareOption icon={Share2} label="Share Link" onPress={handleShareLinkOnly} />
          </View>

          {isSignedIn ? (
            <View className="border-border gap-2 border-t pt-3">
              <Text className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Send inside Supporters
              </Text>
              <View className="border-border bg-background flex-row items-center gap-2 rounded-xl border px-3">
                <Icon as={Search} size={15} className="text-muted-foreground" />
                <Input
                  value={queryText}
                  onChangeText={setQueryText}
                  placeholder="Search businesses to send to..."
                  className="h-10 flex-1 border-0 bg-transparent px-0"
                  accessibilityLabel="Search businesses to share with"
                />
              </View>

              <ScrollView className="max-h-48" keyboardShouldPersistTaps="handled">
                {conversationsQuery.isPending || businessSearchQuery.isFetching ? (
                  <ActivityIndicator className="my-4" />
                ) : recipients.length === 0 ? (
                  <Text variant="muted" className="py-4 text-center text-xs">
                    {debouncedQuery.length >= 2
                      ? 'No matching businesses found.'
                      : 'No recent conversations yet. Search a business above.'}
                  </Text>
                ) : (
                  recipients.map((row) => {
                    const isSent = sentKeys.has(row.key);
                    const isSending = sendingKey === row.key;
                    return (
                      <View
                        key={row.key}
                        className="border-border flex-row items-center justify-between gap-2 border-b py-2"
                      >
                        <View className="flex-1">
                          <Text className="text-sm font-semibold" numberOfLines={1}>
                            {row.name}
                          </Text>
                          <Text variant="muted" className="text-xs" numberOfLines={1}>
                            {row.subtitle}
                          </Text>
                        </View>
                        <Button
                          size="sm"
                          variant={isSent ? 'outline' : 'default'}
                          disabled={isSent || Boolean(sendingKey)}
                          onPress={() => void handleSendInApp(row)}
                        >
                          {isSending ? (
                            <ActivityIndicator
                              size="small"
                              color="#FFFFFF"
                              accessibilityLabel={`Sending to ${row.name}`}
                            />
                          ) : isSent ? (
                            <>
                              <Icon as={Check} size={14} />
                              <Text>Sent</Text>
                            </>
                          ) : (
                            <>
                              <Icon as={Send} size={13} className="text-primary-foreground" />
                              <Text>Send</Text>
                            </>
                          )}
                        </Button>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </SheetContent>
    </Sheet>
  );
}
