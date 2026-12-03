import type { ListingRef } from '@supporters/shared';
import { create } from 'zustand';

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
  setDrawerOpen: (open: boolean) => void;
  setCreateModalOpen: (open: boolean) => void;
  setHeaderVisible: (visible: boolean) => void;
  openEnquiryModal: (info: EnquiryRequest) => void;
  closeEnquiryModal: () => void;
  openShareModal: (info: { title: string; url: string }) => void;
  closeShareModal: () => void;
}

/** Drawer, create sheet, enquiry and share modals: UI state only, no data. */
export const useUiStore = create<UiState>()((set) => ({
  drawerOpen: false,
  createModalOpen: false,
  isHeaderVisible: true,
  enquiryModal: CLOSED_ENQUIRY,
  shareModal: CLOSED_SHARE,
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
}));

/** For code outside React. */
export const openEnquiryModal = (info: EnquiryRequest) =>
  useUiStore.getState().openEnquiryModal(info);
export const openShareModal = (info: { title: string; url: string }) =>
  useUiStore.getState().openShareModal(info);
