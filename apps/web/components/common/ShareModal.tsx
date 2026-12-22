'use client';

import {
  type Conversation,
  type Page,
  searchResponseSchema,
  sendMessageSchema,
} from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Input } from '@supporters/ui-web/components/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Loader2, Mail, Search, Send, Share2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { BusinessLogo } from '@/components/catalog/business-logo';
import { useViewer } from '@/features/auth/use-viewer';
import { chatApi } from '@/features/messaging/chat-api';
import { chatKeys } from '@/features/messaging/chat-cache';
import { peerOf } from '@/features/messaging/chat-mappers';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url?: string;
}

interface ShareRecipient {
  key: string;
  label: string;
  subtitle?: string;
  avatarUrl?: string | null;
  conversationId?: string;
  businessId?: string;
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill="#25D366" />
      <path
        fill="#FFFFFF"
        d="M23.3 8.7A10.2 10.2 0 0 0 7.2 21l-1.3 4.8 4.9-1.3a10.2 10.2 0 0 0 12.5-15.8Zm-7.3 15.8a8.4 8.4 0 0 1-4.3-1.2l-.3-.2-2.9.8.8-2.8-.2-.3a8.5 8.5 0 1 1 7.1 3.7Zm4.7-6.3c-.3-.1-1.5-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a6.9 6.9 0 0 1-2-1.3 7.6 7.6 0 0 1-1.4-1.8c-.1-.2 0-.4.1-.5l.4-.4c.1-.2.2-.3.2-.4a.5.5 0 0 0 0-.5c-.1-.1-.6-1.4-.8-1.9s-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7a11.7 11.7 0 0 0 4.5 4c.6.3 1.1.4 1.5.5.6.2 1.2.2 1.7.1a2.8 2.8 0 0 0 1.8-1.3c.2-.6.2-1.1.2-1.2s-.2-.2-.4-.3Z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill="#0A66C2" />
      <path
        fill="#FFFFFF"
        d="M11.7 13.4H9.3v8.4h2.4v-8.4Zm-1.2-3.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm12.2 7.1c0-2.3-1.2-3.5-3.1-3.5a2.7 2.7 0 0 0-2.4 1.3v-1.1h-2.3v8.4h2.4v-4.5c0-1.2.5-1.9 1.5-1.9s1.4.7 1.4 1.9v4.5h2.4l.1-5.1Z"
      />
    </svg>
  );
}

export function ShareModal({ isOpen, onClose, title, url }: ShareModalProps) {
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [sentKeys, setSentKeys] = useState<Record<string, boolean>>({});
  const shareUrl =
    typeof window !== 'undefined' ? url || window.location.href : 'https://supporters.in';

  const trimmedQuery = recipientQuery.trim();

  const conversations = useQuery<Page<Conversation>>({
    queryKey: ['share-conversations'],
    enabled: isOpen && viewer !== null,
    staleTime: 30_000,
    queryFn: () => chatApi.conversations({ limit: 8 }),
  });

  const businessMatches = useQuery({
    queryKey: ['share-business-search', trimmedQuery],
    enabled: isOpen && viewer !== null && trimmedQuery.length >= 2,
    staleTime: 30_000,
    queryFn: async () =>
      searchResponseSchema.parse(
        await api.request(`/v1/search?type=business&q=${encodeURIComponent(trimmedQuery)}&limit=6`),
      ).data,
  });

  const recipients = useMemo<ShareRecipient[]>(() => {
    const list: ShareRecipient[] = [];
    const seenBusinessIds = new Set<string>();
    const lowerQuery = trimmedQuery.toLowerCase();

    for (const convo of conversations.data?.data ?? []) {
      const peer = peerOf(convo);
      if (lowerQuery && !peer.name.toLowerCase().includes(lowerQuery)) continue;
      if (convo.side === 'user') seenBusinessIds.add(convo.business.id);
      list.push({
        key: `conv:${convo.id}`,
        label: peer.name,
        subtitle: convo.lastMessage?.body ?? peer.subtitle ?? 'Recent chat',
        avatarUrl: peer.avatarUrl,
        conversationId: convo.id,
        businessId: convo.business.id,
      });
    }

    for (const item of businessMatches.data ?? []) {
      if (item.type !== 'business') continue;
      const business = item.business;
      if (seenBusinessIds.has(business.id)) continue;
      seenBusinessIds.add(business.id);
      list.push({
        key: `biz:${business.id}`,
        label: business.name,
        subtitle: `${business.category.name} · ${business.city.name}`,
        avatarUrl: business.logo?.url,
        businessId: business.id,
      });
    }

    return list;
  }, [conversations.data, businessMatches.data, trimmedQuery]);

  const sendInApp = useMutation({
    mutationFn: async (recipient: ShareRecipient) => {
      const targetConversationId = recipient.conversationId
        ? recipient.conversationId
        : recipient.businessId
          ? (await chatApi.open(recipient.businessId)).id
          : null;
      if (!targetConversationId) throw new Error('Select a recipient to send.');
      const payload = sendMessageSchema.parse({
        type: 'text',
        body: `${title}\n${shareUrl}`,
      });
      await chatApi.send(targetConversationId, crypto.randomUUID(), payload);
      return recipient;
    },
    onSuccess: (recipient) => {
      setSentKeys((prev) => ({ ...prev, [recipient.key]: true }));
      void queryClient.invalidateQueries({ queryKey: chatKeys.inboxes });
      notify(`Sent to ${recipient.label}.`, 'success');
    },
    onError: (err) => {
      notify(errorMessage(err), 'error');
    },
  });

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    notify('Link copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/35 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-card rounded-3xl max-w-md w-full border border-border shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Share"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Share</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground mt-3 mb-4 line-clamp-2">{title}</p>

        <div className="flex items-center gap-2 p-2 bg-muted border border-border rounded-2xl mb-4">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Share link"
            className="bg-transparent text-xs text-foreground flex-1 px-2 focus:outline-none overflow-hidden text-ellipsis"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover transition-colors shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </>
            )}
          </button>
        </div>

        {viewer && (
          <div className="mb-4 space-y-2.5 rounded-2xl border border-border bg-muted/40 p-3">
            <p className="text-xs font-semibold text-foreground">Send inside Supporters</p>
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={recipientQuery}
                onChange={(event) => setRecipientQuery(event.target.value)}
                placeholder="Search chats or businesses..."
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>

            {conversations.isPending || businessMatches.isFetching ? (
              <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                <span>Finding contacts...</span>
              </div>
            ) : recipients.length === 0 ? (
              <p className="py-2 text-xs text-muted-foreground">
                {trimmedQuery.length >= 2
                  ? 'No matching chats or businesses found.'
                  : 'Type a business name to send in Messages.'}
              </p>
            ) : (
              <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
                {recipients.map((recipient) => {
                  const isSent = Boolean(sentKeys[recipient.key]);
                  const isSending =
                    sendInApp.isPending && sendInApp.variables?.key === recipient.key;
                  return (
                    <li
                      key={recipient.key}
                      className="flex items-center justify-between gap-2 rounded-xl bg-card px-2.5 py-2 border border-border/70"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <BusinessLogo
                          name={recipient.label}
                          url={recipient.avatarUrl}
                          className="size-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {recipient.label}
                          </p>
                          {recipient.subtitle && (
                            <p className="truncate text-[11px] text-muted-foreground">
                              {recipient.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={isSent ? 'outline' : 'default'}
                        disabled={isSending || isSent}
                        onClick={() => sendInApp.mutate(recipient)}
                        className="h-7 shrink-0 rounded-full px-3 text-xs"
                      >
                        {isSending ? (
                          <Loader2 className="size-3 animate-spin" aria-hidden />
                        ) : isSent ? (
                          <>
                            <Check className="size-3 text-success" aria-hidden />
                            Sent
                          </>
                        ) : (
                          <>
                            <Send className="size-3" aria-hidden />
                            Send
                          </>
                        )}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              window.open(
                `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + shareUrl)}`,
                '_blank',
              );
              onClose();
            }}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border border-border hover:bg-emerald-50 hover:border-emerald-200 text-xs font-medium text-foreground transition-colors"
          >
            <WhatsAppIcon />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => {
              window.open(
                `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
                '_blank',
              );
              onClose();
            }}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border border-border hover:bg-primary-soft hover:border-primary/20 text-xs font-medium text-foreground transition-colors"
          >
            <LinkedInIcon />
            <span>LinkedIn</span>
          </button>
          <button
            type="button"
            onClick={() => {
              window.open(
                `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareUrl)}`,
                '_blank',
              );
              onClose();
            }}
            className="flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border border-border hover:bg-muted text-xs font-medium text-foreground transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center">
              <Mail className="w-3.5 h-3.5" aria-hidden />
            </span>
            <span>Email</span>
          </button>
        </div>
      </div>
    </div>
  );
}
