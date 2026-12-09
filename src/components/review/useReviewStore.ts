import { createContext, useContext, useSyncExternalStore } from 'react';
import { createReviewStore, type ReviewStore } from '@/lib/review/storage';

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const appReviewStore = createReviewStore(browserStorage());

/** Tests wrap the review page in a provider with their own store. */
export const ReviewStoreContext = createContext<ReviewStore>(appReviewStore);

export function useReviewStore() {
  const store = useContext(ReviewStoreContext);
  const state = useSyncExternalStore(store.subscribe, store.getState);
  return { state, update: store.update };
}
