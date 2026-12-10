'use client';

import React, { createContext, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ListingRef } from '@supporters/shared';
import { z } from 'zod';
import { chatApi } from '@/features/messaging/chat-api';
import { errorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';
import {
  type AuthModalState,
  type AuthModalView,
  INITIAL_AUTH_MODAL_STATE,
  type OpenAuthModalOptions,
  type SwitchAuthViewExtra,
  closeAuthState,
  openAuthState,
  switchAuthView,
} from './modal-state';

/**
 * What is still shared across screens: the Contact Supplier dialog (opened from listing and
 * business pages, mounted once in the root layout) and "open a conversation with this business".
 * Everything else the prototype kept here (posts, businesses, saved ids, notifications, toasts,
 * confirmations, drafts) now comes from the API through TanStack Query, or from Sonner.
 */

interface EnquiryInfo {
  title: string;
  businessName: string;
  businessId?: string;
  listing?: ListingRef;
}

interface EnquiryTarget {
  isOpen: boolean;
  targetTitle?: string;
  targetBusinessName?: string;
  targetBusinessId?: string;
  /** The product or service to enquire about; without it the form offers the business's listings. */
  targetListing?: ListingRef;
}

interface AppContextType {
  /** Opens (or finds) the real thread with a business, then shows it. */
  openConversationWithBusiness: (businessId: string) => void;

  enquiryState: EnquiryTarget;
  openEnquiryModal: (info: EnquiryInfo) => void;
  closeEnquiryModal: () => void;

  authModalState: AuthModalState;
  openAuthModal: (options?: OpenAuthModalOptions) => void;
  setAuthModalView: (view: AuthModalView, extra?: SwitchAuthViewExtra) => void;
  closeAuthModal: () => void;

  isBusinessOnboardingOpen: boolean;
  openBusinessOnboardingModal: () => void;
  closeBusinessOnboardingModal: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [enquiryState, setEnquiryState] = useState<EnquiryTarget>({ isOpen: false });
  const [authModalState, setAuthModalState] = useState<AuthModalState>(INITIAL_AUTH_MODAL_STATE);
  const [isBusinessOnboardingOpen, setBusinessOnboardingOpen] = useState(false);

  const openConversationWithBusiness = (businessId: string) => {
    if (!z.uuid().safeParse(businessId).success) {
      router.push('/messages');
      return;
    }
    chatApi.open(businessId).then(
      (conversation) => router.push(`/messages/${conversation.id}`),
      (error: unknown) => notify(errorMessage(error), 'error'),
    );
  };

  const openEnquiryModal = (info: EnquiryInfo) => {
    setEnquiryState({
      isOpen: true,
      targetTitle: info.title,
      targetBusinessName: info.businessName,
      targetBusinessId: info.businessId,
      targetListing: info.listing,
    });
  };

  const closeEnquiryModal = () => {
    setEnquiryState({ isOpen: false });
  };

  const openAuthModal = (options?: OpenAuthModalOptions) => {
    setAuthModalState(openAuthState(options));
  };

  const setAuthModalView = (view: AuthModalView, extra?: SwitchAuthViewExtra) => {
    setAuthModalState((current) => switchAuthView(current, view, extra));
  };

  const closeAuthModal = () => {
    setAuthModalState(closeAuthState());
  };

  const openBusinessOnboardingModal = () => {
    setBusinessOnboardingOpen(true);
  };

  const closeBusinessOnboardingModal = () => {
    setBusinessOnboardingOpen(false);
  };

  return (
    <AppContext.Provider
      value={{
        openConversationWithBusiness,
        enquiryState,
        openEnquiryModal,
        closeEnquiryModal,
        authModalState,
        openAuthModal,
        setAuthModalView,
        closeAuthModal,
        isBusinessOnboardingOpen,
        openBusinessOnboardingModal,
        closeBusinessOnboardingModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
