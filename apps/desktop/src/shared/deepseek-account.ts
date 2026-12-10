export interface DeepSeekAccountStatus {
  connected: boolean;
  dshSignedIn: boolean;
}

export type DeepSeekAccountFailure =
  | 'dsh-signed-out'
  | 'read-failed'
  | 'write-failed'
  | 'in-progress'
  | 'cancelled'
  | 'timeout'
  | 'network'
  | 'auth-failed';

export interface DeepSeekAccountWallet {
  currency: string;
  amount: number;
}

export interface DeepSeekAccountDetails {
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  balance: DeepSeekAccountWallet | null;
  bonus: DeepSeekAccountWallet | null;
  totalCost: DeepSeekAccountWallet | null;
}

export type DeepSeekUsageRange = 'last7Days' | 'last30Days' | 'thisMonth';

export interface DeepSeekUsagePoint {
  time: number;
  cost: number;
}

export interface DeepSeekUsage {
  range: DeepSeekUsageRange;
  currency: string;
  cost: number;
  requests: number;
  tokens: number;
  daily: DeepSeekUsagePoint[];
}

export type DeepSeekAccountActionResult =
  | { ok: true; status: DeepSeekAccountStatus }
  | { ok: false; reason: DeepSeekAccountFailure; status: DeepSeekAccountStatus };
