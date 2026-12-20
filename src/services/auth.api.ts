import { apiClient } from '@/services/api-client';
import { setRole } from '@/services/business';
import type { User, AuthResponse, SessionResponse } from '@/types';

export const authApi = {
  async login(email: string, password: string, remember = true): Promise<AuthResponse> {
    const result = await apiClient.post<AuthResponse>('/auth/login', { email, password });
    apiClient.setSession(result.token, result.refresh_token, remember);
    return result;
  },

  async signup(
    email: string,
    password: string,
    businessName: string,
    username: string
  ): Promise<AuthResponse> {
    const result = await apiClient.post<AuthResponse>('/auth/signup', {
      email,
      password,
      business_name: businessName,
      username,
    });
    // No token when the email still needs confirming
    if (result.token) apiClient.setSession(result.token, result.refresh_token);
    return result;
  },

  async getSession(): Promise<SessionResponse> {
    const session = await apiClient.get<SessionResponse>('/auth/session');
    setRole(session.role);
    return session;
  },

  async updateProfile(
    updates: Partial<Pick<User, 'username' | 'business_name' | 'phone_e164' | 'timezone'>>
  ): Promise<User> {
    const result = await apiClient.patch<{ user: User }>('/auth/profile', updates);
    return result.user;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async forgotPassword(email: string): Promise<void> {
    await apiClient.post('/auth/forgot-password', { email });
  },

  async resendConfirmation(email: string): Promise<void> {
    await apiClient.post('/auth/resend-confirmation', { email });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/reset-password', { token, new_password: newPassword });
  },

  async logout(): Promise<void> {
    await apiClient.post<{ message: string }>('/auth/logout', {});
    apiClient.clearToken();
  },
};

export type { User, AuthResponse, SessionResponse };
