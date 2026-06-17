import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

export interface PlatformStats {
  totalUsers: number;
  totalEarning: string;
  totalDeposit: string;
  activeInvestments: number;
  launchDate: string;
  currency: string;
}
export interface UserSummary {
  displayName: string | null;
  referralCode: string;
  balance: string;
  totalInvested: string;
  totalEarned: string;
  totalWithdrawn: string;
  totalDeposited: string;
  activeInvestments: number;
  unreadNotifications: number;
  spinCredits: number;
  isActivated: boolean;
}
export interface Plan {
  id: string;
  name: string;
  price: string;
  dailyProfit: string;
  totalProfit: string;
  expiryUnit: string;
  expiryValue: number;
  durationDays: number;
  description: string | null;
  position: number;
  totalPurchaseLimit: number | null;
  perUserLimit: number | null;
  purchaseCount: number;
}
export interface Investment {
  id: string;
  planName: string;
  amountInvested: string;
  dailyProfit: string;
  totalProfit: string;
  todayEarned: string;
  status: string;
  purchasedAt: string;
  expiresAt: string;
  runningDays: number;
  durationDays: number;
}

export interface ReferralLevelInfo {
  level: number;
  count: number;
  commissionPercent: string;
  commissionType: string;
  commissionFixed: string | null;
}
export interface ReferralInfo {
  referralCode: string;
  totalCommission: string;
  thisMonthCommission: string;
  totalReferrals: number;
  activeReferrals: number;
  levels: ReferralLevelInfo[];
}
export interface ReferralEarning {
  id: string;
  sourcePhone: string;
  level: number;
  percent: string;
  amount: string;
  source: string;
  createdAt: string;
}
export interface TeamMember {
  phone: string;
  joinedAt: string;
  totalInvested: string;
  status: string;
  isActive: boolean;
}
export interface FullTeamLevel {
  level: number;
  count: number;
  commissionPercent: string;
  commissionType: string;
  commissionFixed: string | null;
  members: TeamMember[];
}

export interface DepositInfo {
  method: { id: string; channel: string; label: string | null; accountValue: string; instructions: string | null };
  instructions: string;
  minDeposit: string;
  maxDeposit: string;
}
export interface PublicSettings {
  minDeposit: string;
  maxDeposit: string;
  minWithdrawal: string;
  maxWithdrawal: string;
  withdrawalFeePercent: string;
  depositInstructions: string;
  withdrawalInstructions: string;
  supportTelegramUrl: string;
  supportTelegramUsername: string;
  depositEnabled: boolean;
  withdrawalEnabled: boolean;
  referralEnabled: boolean;
  supportEnabled: boolean;
  withdrawAccountWaitDays: string;
  withdrawAccountWaitEnabled: boolean;
  withdrawPasswordWaitDays: string;
  withdrawPasswordWaitEnabled: boolean;
  withdrawalScheduleEnabled: boolean;
  withdrawalBlockedDays: string;
  withdrawalOpenHour: number;
  withdrawalCloseHour: number;
  channels: string[];
}
export interface TxRecord {
  id: string;
  type: string;
  status: string;
  channel: string;
  amount: string;
  referenceId: string | null;
  createdAt: string;
  approvedAt: string | null;
}

const get = async <T>(url: string): Promise<T> => (await api.get(url)).data.data as T;

export const usePlatformStats = () =>
  useQuery({ queryKey: ['platform'], queryFn: () => get<PlatformStats>('/dashboard/platform') });

export const useUserSummary = (enabled: boolean) =>
  useQuery({
    queryKey: ['summary'],
    queryFn: () => get<UserSummary>('/dashboard/summary'),
    enabled,
  });

export const usePlans = () =>
  useQuery({ queryKey: ['plans'], queryFn: () => get<Plan[]>('/investments/plans') });

export const useMyInvestments = (enabled: boolean) =>
  useQuery({
    queryKey: ['my-investments'],
    queryFn: () => get<Investment[]>('/investments/mine'),
    enabled,
  });

export interface ReferralTierPublic {
  level: number;
  commissionType: string;
  commissionPercent: string;
  commissionFixed: string | null;
}
export const useReferralStructure = () =>
  useQuery({
    queryKey: ['ref-structure'],
    queryFn: () => get<ReferralTierPublic[]>('/referrals/structure'),
  });

export const useReferralInfo = (enabled: boolean) =>
  useQuery({ queryKey: ['ref-info'], queryFn: () => get<ReferralInfo>('/referrals/info'), enabled });

export const useReferralEarnings = (enabled: boolean) =>
  useQuery({
    queryKey: ['ref-earnings'],
    queryFn: () => get<ReferralEarning[]>('/referrals/earnings'),
    enabled,
  });

export const useTeam = (enabled: boolean) =>
  useQuery({ queryKey: ['ref-team'], queryFn: () => get<TeamMember[]>('/referrals/team'), enabled });

export const useReferralFullTeam = (enabled: boolean) =>
  useQuery({ queryKey: ['ref-full-team'], queryFn: () => get<FullTeamLevel[]>('/referrals/full-team'), enabled });

export const usePurchasePlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => api.post('/investments/purchase', { planId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['summary'] });
      void qc.invalidateQueries({ queryKey: ['my-investments'] });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
  });
};

export const usePublicSettings = () =>
  useQuery({ queryKey: ['settings-public'], queryFn: () => get<PublicSettings>('/settings/public') });

export const useTxHistory = (type: 'DEPOSIT' | 'WITHDRAWAL' | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ['tx-history', type ?? 'all'],
    queryFn: () => get<TxRecord[]>(`/transactions${type ? `?type=${type}` : ''}`),
    enabled,
  });

export interface EarningRecord {
  id: string;
  planName: string;
  amount: string;
  forDate: string;
  status: 'PENDING' | 'CLAIMED' | 'EXPIRED';
}
export const useEarnings = (enabled: boolean) =>
  useQuery({
    queryKey: ['earnings'],
    queryFn: () => get<EarningRecord[]>('/investments/earnings'),
    enabled,
  });

// ---- Claimable daily earnings ----
export interface ClaimSummary {
  claimableAmount: string;
  count: number;
  nextExpiresAt: string | null;
  items: { id: string; planName: string; amount: string; forDate: string; expiresAt: string | null }[];
}
export const useClaimable = (enabled: boolean) =>
  useQuery({
    queryKey: ['claimable'],
    queryFn: () => get<ClaimSummary>('/investments/claimable'),
    enabled,
    refetchInterval: 60_000,
  });
export const useClaim = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/investments/claim'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['claimable'] });
      void qc.invalidateQueries({ queryKey: ['earnings'] });
      void qc.invalidateQueries({ queryKey: ['summary'] });
      void qc.invalidateQueries({ queryKey: ['my-investments'] });
    },
  });
};

export const useDepositInfo = (channel: string | null) =>
  useQuery({
    queryKey: ['deposit-info', channel],
    queryFn: () => get<DepositInfo>(`/transactions/deposit-info?channel=${channel}`),
    enabled: !!channel,
    // Always pull a freshly-rotated account number — never serve a cached one,
    // so each view (and each refresh) shows a different number.
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });

export const useCreateDeposit = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { channel: string; paymentMethodId: string; amount: number; accountNumber?: string; referenceId: string }) =>
      api.post('/transactions/deposit', body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['tx-history'] }),
  });
};

export const useCreateWithdrawal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { channel: string; amount: number; withdrawalPassword: string }) =>
      api.post('/transactions/withdrawal', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tx-history'] });
      void qc.invalidateQueries({ queryKey: ['summary'] });
    },
  });
};

// ---- Account security (login + withdrawal passwords) ----
export interface WithdrawalSecurity {
  hasWithdrawalPassword: boolean;
  frozenUntil: string | null;
}
export const useWithdrawalSecurity = (enabled: boolean) =>
  useQuery({
    queryKey: ['withdrawal-security'],
    queryFn: () => get<WithdrawalSecurity>('/auth/withdrawal-security'),
    enabled,
  });
export const useChangePassword = () =>
  useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      api.put('/auth/password', body),
  });
export const useSetWithdrawalPassword = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { currentPassword?: string; withdrawalPassword: string }) =>
      api.put('/auth/withdrawal-password', body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['withdrawal-security'] }),
  });
};

// ---- Withdrawal accounts ----
export interface WithdrawalAccount {
  id: string;
  channel: string;
  accountValue: string;
  accountName: string | null;
  updatedAt: string;
}
export interface WithdrawalAccounts {
  accounts: WithdrawalAccount[];
  cooldownDays: number;
  canEdit: boolean;
  nextEditableAt: string | null;
}
export const useWithdrawalAccounts = (enabled: boolean) =>
  useQuery({
    queryKey: ['withdrawal-accounts'],
    queryFn: () => get<WithdrawalAccounts>('/withdrawal-accounts'),
    enabled,
  });
export const useSaveWithdrawalAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { channel: string; accountValue: string; accountName?: string; withdrawalPassword: string }) =>
      api.put('/withdrawal-accounts', body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['withdrawal-accounts'] }),
  });
};

// ---- Notification popup ----
export interface PopupNotification {
  recipientId: string;
  title: string;
  body: string;
  type: string;
  priority: number;
  imageUrl: string | null;
  pinned: boolean;
  createdAt: string;
}
export const useNotificationPopup = (enabled: boolean) =>
  useQuery({
    queryKey: ['notification-popup'],
    queryFn: () => get<PopupNotification | null>('/notifications/popup'),
    enabled,
    staleTime: 30_000,
  });
export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notification-popup'] });
      void qc.invalidateQueries({ queryKey: ['summary'] });
    },
  });
};

// ---- Lucky spin ----
export interface SpinPrize { id: string; label: string; amount: string; color: string; position: number }
export interface SpinStatus {
  credits: number;
  prizes: SpinPrize[];
  history: { id: string; label: string; amount: string; createdAt: string }[];
}
export const useSpinStatus = (enabled: boolean) =>
  useQuery({ queryKey: ['spin'], queryFn: () => get<SpinStatus>('/spin'), enabled });
export const useSpin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/spin'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['spin'] });
      void qc.invalidateQueries({ queryKey: ['summary'] });
    },
  });
};
