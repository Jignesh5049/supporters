import type { ListingRef } from '@supporters/shared';
import { create } from 'zustand';
import {
  CLOSED_AUTH_MODAL,
  closeAuthState,
  openAuthState,
  switchAuthView,
  type AuthModalState,
  type AuthModalView,
  type OpenAuthModalOptions,
  type SwitchAuthViewExtra,
} from '../features/auth/auth-modal-state';

export interface EnquiryTarget {
  isOpen: boolean;
  targetTitle?: string;
  targetBusinessName?: string;
  targetBusinessId?: string;
  /** The product or service the form is about; without it the buyer picks one. */
  targetListing?: ListingRef;
}

export interface EnquiryRequest {
  title: string;
  businessName: string;
  businessId?: string;
  listing?: ListingRef;
}

export interface ShareTarget {
  isOpen: boolean;
  title: string;
  url: string;
}

const CLOSED_ENQUIRY: EnquiryTarget = { isOpen: false };
const CLOSED_SHARE: ShareTarget = { isOpen: false, title: '', url: '' };

interface UiState {
  drawerOpen: boolean;
  createModalOpen: boolean;
  /** The home feed hides the header while scrolling down. */
  isHeaderVisible: boolean;
  enquiryModal: EnquiryTarget;
  shareModal: ShareTarget;
  authModal: AuthModalState;
  setDrawerOpen: (open: boolean) => void;
  setCreateModalOpen: (open: boolean) => void;
  setHeaderVisible: (visible: boolean) => void;
  openEnquiryModal: (info: EnquiryRequest) => void;
  closeEnquiryModal: () => void;
  openShareModal: (info: { title: string; url: string }) => void;
  closeShareModal: () => void;
  openAuthModal: (options?: OpenAuthModalOptions) => void;
  setAuthModalView: (view: AuthModalView, extra?: SwitchAuthViewExtra) => void;
  closeAuthModal: () => void;
}

/** Drawer, create sheet, enquiry, share and auth modals: UI state only. */
export const useUiStore = create<UiState>()((set) => ({
  drawerOpen: false,
  createModalOpen: false,
  isHeaderVisible: true,
  enquiryModal: CLOSED_ENQUIRY,
  shareModal: CLOSED_SHARE,
  authModal: CLOSED_AUTH_MODAL,
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setCreateModalOpen: (createModalOpen) => set({ createModalOpen }),
  setHeaderVisible: (isHeaderVisible) => set({ isHeaderVisible }),
  openEnquiryModal: (info) =>
    set({
      enquiryModal: {
        isOpen: true,
        targetTitle: info.title,
        targetBusinessName: info.businessName,
        targetBusinessId: info.businessId,
        targetListing: info.listing,
      },
    }),
  closeEnquiryModal: () => set({ enquiryModal: CLOSED_ENQUIRY }),
  openShareModal: (info) => set({ shareModal: { isOpen: true, ...info } }),
  closeShareModal: () => set({ shareModal: CLOSED_SHARE }),
  openAuthModal: (options) => set({ drawerOpen: false, authModal: openAuthState(options) }),
  setAuthModalView: (view, extra) =>
    set((state) => ({ authModal: switchAuthView(state.authModal, view, extra) })),
  closeAuthModal: () => set({ authModal: closeAuthState() }),
}));

/** For code outside React. */
export const openEnquiryModal = (info: EnquiryRequest) =>
  useUiStore.getState().openEnquiryModal(info);
export const openShareModal = (info: { title: string; url: string }) =>
  useUiStore.getState().openShareModal(info);
export const openAuthModal = (options?: OpenAuthModalOptions) =>
  useUiStore.getState().openAuthModal(options);
