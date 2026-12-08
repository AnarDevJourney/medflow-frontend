import { useSyncExternalStore } from "react";

// Who opens the dialog (account menu, profile page, Ctrl+K) and who has to
// start over after an import (the table settings cache, see AppLayout)
interface State {
  open: boolean;
  epoch: number; // +1 after every import
}

let state: State = { open: false, epoch: 0 };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const openProfileTransfer = () => set({ open: true });
export const closeProfileTransfer = () => set({ open: false });
export const markProfileImported = () => set({ epoch: state.epoch + 1 });

export const useProfileTransferOpen = () =>
  useSyncExternalStore(subscribe, () => state.open);
export const useProfileImportEpoch = () =>
  useSyncExternalStore(subscribe, () => state.epoch);
