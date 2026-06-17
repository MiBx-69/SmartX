import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

// ---- Types ----
export interface AdminOverview {
  users: number;
  banned: number;
  activeInvestments: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalBalance: string;
  totalDeposited: string;
  totalWithdrawn: string;
  totalInvested: string;
  totalEarned: string;
}
export interface AdminUser {
  id: string;
  phone: string;
  displayName: string | null;
  referralCode: string;
  status: string;
  balance: string;
  totalInvested: string;
  totalDeposited: string;
  createdAt: string;
}
export interface AdminPlan {
  id: string;
  name: string;
  price: string;
  dailyProfit: string;
  totalProfit: string;
  expiryUnit: string;
  expiryValue: number;
  durationDays: number;
  description: string | null;
  isActive: boolean;
  position: number;
  totalPurchaseLimit: number | null;
  perUserLimit: number | null;
}
export interface AdminTx {
  id: string;
  userPhone: string;
  type: string;
  status: string;
  channel: string;
  amount: string;
  accountNumber: string | null;
  referenceId: string | null;
  createdAt: string;
}
export interface PaymentMethod {
  id: string;
  channel: string;
  label: string | null;
  accountValue: string;
  instructions: string | null;
  isActive: boolean;
  rotationOrder: number;
}
export interface ReferralTier {
  level: number;
  commissionType: 'PERCENT' | 'FIXED';
  commissionPercent: string;
  commissionFixed: string | null;
  isActive: boolean;
}
export interface AdminReferralStats {
  totalReferrals: number;
  activeReferrals: number;
  totalCommissionPaid: string;
  thisMonthCommission: string;
  lastMonthCommission: string;
  thisMonthNewReferrals: number;
}
export interface LeaderboardEntry {
  phone: string;
  displayName: string | null;
  referralCode: string;
  totalCommission: string;
  earningCount: number;
}
export interface AdminCommissionLog {
  id: string;
  earnerPhone: string;
  earnerName: string | null;
  sourcePhone: string;
  level: number;
  percent: string;
  amount: string;
  source: string;
  createdAt: string;
}
export interface AuditEntry {
  id: string;
  actorPhone: string;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  ip: string | null;
  createdAt: string;
}

const data = async <T>(url: string): Promise<T> => (await api.get(url)).data.data as T;

// ---- Dashboard ----
export const useAdminOverview = () =>
  useQuery({ queryKey: ['admin', 'overview'], queryFn: () => data<AdminOverview>('/admin/overview') });

// ---- Users ----
export const useAdminUsers = (search: string, status: string) =>
  useQuery({
    queryKey: ['admin', 'users', search, status],
    queryFn: () =>
      data<AdminUser[]>(
        `/admin/users?limit=50${search ? `&search=${encodeURIComponent(search)}` : ''}${status ? `&status=${status}` : ''}`,
      ),
  });

export const useBanUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, banned }: { id: string; banned: boolean }) => api.post(`/admin/users/${id}/ban`, { banned }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
};

export const useAdjustBalance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { id: string; amount: number; direction: 'add' | 'subtract'; reason?: string }) =>
      api.post(`/admin/users/${p.id}/balance`, { amount: p.amount, direction: p.direction, reason: p.reason }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
};

export const useAdminSetPassword = () =>
  useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      api.post(`/admin/users/${id}/set-password`, { password }),
  });

export const useAdminSetWithdrawalPassword = () =>
  useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      api.post(`/admin/users/${id}/set-withdrawal-password`, { password }),
  });

// ---- Plans ----
export const useAdminPlans = () =>
  useQuery({ queryKey: ['admin', 'plans'], queryFn: () => data<AdminPlan[]>('/admin/plans') });

export const useSavePlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id ? api.patch(`/admin/plans/${id}`, body) : api.post('/admin/plans', body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'plans'] }),
  });
};

export const useDeletePlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/plans/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'plans'] }),
  });
};

// ---- Lucky-spin prizes ----
export interface AdminSpinPrize {
  id: string;
  label: string;
  amount: string;
  color: string;
  position: number;
  weight: number;
  isActive: boolean;
}

export const useAdminSpinPrizes = () =>
  useQuery({ queryKey: ['admin', 'spin-prizes'], queryFn: () => data<AdminSpinPrize[]>('/admin/spin-prizes') });

export const useSaveSpinPrize = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id ? api.patch(`/admin/spin-prizes/${id}`, body) : api.post('/admin/spin-prizes', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'spin-prizes'] });
      void qc.invalidateQueries({ queryKey: ['spin'] });
    },
  });
};

export const useDeleteSpinPrize = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/spin-prizes/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'spin-prizes'] });
      void qc.invalidateQueries({ queryKey: ['spin'] });
    },
  });
};

// ---- Transactions / approvals ----
export const useAdminTransactions = (status: string, type: string) =>
  useQuery({
    queryKey: ['admin', 'tx', status, type],
    queryFn: () =>
      data<AdminTx[]>(`/admin/transactions?limit=50${status ? `&status=${status}` : ''}${type ? `&type=${type}` : ''}`),
  });

export const useApproveTx = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/transactions/${id}/approve`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'tx'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
  });
};

export const useRejectTx = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) => api.post(`/transactions/${id}/reject`, { notes }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'tx'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
  });
};

// ---- Config ----
export const usePaymentMethods = () =>
  useQuery({ queryKey: ['admin', 'pm'], queryFn: () => data<PaymentMethod[]>('/admin/config/payment-methods') });

export const useSavePaymentMethod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      id ? api.patch(`/admin/config/payment-methods/${id}`, body) : api.post('/admin/config/payment-methods', body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'pm'] }),
  });
};

export const useDeletePaymentMethod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/config/payment-methods/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'pm'] }),
  });
};

export const useReferralTiers = () =>
  useQuery({ queryKey: ['admin', 'tiers'], queryFn: () => data<ReferralTier[]>('/admin/config/referral-tiers') });

export const useSaveTier = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { level: number; commissionType: 'PERCENT' | 'FIXED'; commissionPercent: number; commissionFixed?: number; isActive: boolean }) =>
      api.put('/admin/config/referral-tiers', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'tiers'] });
      void qc.invalidateQueries({ queryKey: ['ref-structure'] });
    },
  });
};

export const useDeleteTier = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (level: number) => api.delete(`/admin/config/referral-tiers/${level}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'tiers'] });
      void qc.invalidateQueries({ queryKey: ['ref-structure'] });
    },
  });
};

export const useAdminReferralStats = () =>
  useQuery({ queryKey: ['admin', 'ref-stats'], queryFn: () => data<AdminReferralStats>('/admin/referrals/stats') });

export const useAdminLeaderboard = () =>
  useQuery({ queryKey: ['admin', 'ref-leaderboard'], queryFn: () => data<LeaderboardEntry[]>('/admin/referrals/leaderboard') });

export const useAdminCommissionLog = () =>
  useQuery({ queryKey: ['admin', 'ref-log'], queryFn: () => data<AdminCommissionLog[]>('/admin/referrals/log') });

export const useAdminSettings = () =>
  useQuery({ queryKey: ['admin', 'settings'], queryFn: () => data<Record<string, string>>('/admin/config/settings') });

export const useSaveSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: Record<string, string>) => api.put('/admin/config/settings', { settings }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
      void qc.invalidateQueries({ queryKey: ['settings-public'] });
    },
  });
};

// ---- Notifications ----
export interface BroadcastPayload {
  title: string;
  body: string;
  type: string;
  recipient: string;
  priority?: number;
  imageUrl?: string;
  expiresAt?: string;
  pinned?: boolean;
}
export const useBroadcast = () =>
  useMutation({
    mutationFn: (payload: BroadcastPayload) => api.post('/admin/notifications', payload),
  });

export const useSendUserNotification = () =>
  useMutation({
    mutationFn: (payload: BroadcastPayload & { userId: string }) => {
      const { userId, ...rest } = payload;
      return api.post('/admin/notifications', { ...rest, recipient: 'SELECTED', userIds: [userId] });
    },
  });

// ---- Analytics ----
export interface DayBucket {
  date: string;
  deposits: string;
  withdrawals: string;
  signups: number;
}
export const useAnalytics = (days = 14) =>
  useQuery({ queryKey: ['admin', 'analytics', days], queryFn: () => data<DayBucket[]>(`/admin/analytics?days=${days}`) });

export const useRunAccrual = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/admin/accrual/run'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
  });
};

// ---- Audit ----
export const useAuditLog = (action: string) =>
  useQuery({
    queryKey: ['admin', 'audit', action],
    queryFn: () => data<AuditEntry[]>(`/admin/audit?limit=50${action ? `&action=${encodeURIComponent(action)}` : ''}`),
  });
