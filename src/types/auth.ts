export interface User {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  provider: 'google' | 'twitter' | 'wallet';
  walletAddress?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}