import { create } from 'zustand';
import type { UserProfile, Transaction, Notification, ChatMessage } from '@/types/banking';

interface BankingState {
  user: UserProfile | null;
  transactions: Transaction[];
  notifications: Notification[];
  chatMessages: ChatMessage[];
  isAccountBlocked: boolean;
  isVerifying: boolean;
  verificationResult: 'success' | 'failed' | null;
  pendingTransaction: Transaction | null;

  setUser: (user: UserProfile | null) => void;
  addTransaction: (tx: Transaction) => void;
  addNotification: (n: Notification) => void;
  markNotificationRead: (id: string) => void;
  addChatMessage: (msg: ChatMessage) => void;
  setAccountBlocked: (blocked: boolean) => void;
  setIsVerifying: (v: boolean) => void;
  setVerificationResult: (r: 'success' | 'failed' | null) => void;
  setPendingTransaction: (tx: Transaction | null) => void;
  updateTransactionStatus: (id: string, status: Transaction['status']) => void;
  resetChat: () => void;
}

export const useBankingStore = create<BankingState>((set) => ({
  user: null,
  transactions: [],
  notifications: [],
  chatMessages: [],
  isAccountBlocked: false,
  isVerifying: false,
  verificationResult: null,
  pendingTransaction: null,

  setUser: (user) => set({ user }),
  addTransaction: (tx) => set((s) => ({ transactions: [tx, ...s.transactions] })),
  addNotification: (n) => set((s) => ({ notifications: [n, ...s.notifications] })),
  markNotificationRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  addChatMessage: (msg) => set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  setAccountBlocked: (blocked) => set({ isAccountBlocked: blocked }),
  setIsVerifying: (v) => set({ isVerifying: v }),
  setVerificationResult: (r) => set({ verificationResult: r }),
  setPendingTransaction: (tx) => set({ pendingTransaction: tx }),
  updateTransactionStatus: (id, status) =>
    set((s) => ({
      transactions: s.transactions.map((t) =>
        t.id === id ? { ...t, status } : t
      ),
    })),
  resetChat: () => set({ chatMessages: [] }),
}));
