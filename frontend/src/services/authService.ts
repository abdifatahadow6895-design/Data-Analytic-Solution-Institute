import api from '@/services/api';
import type { AuthUser } from '@/types/auth';

interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
    accessToken: string;
  };
}

export async function loginRequest(email: string, password: string): Promise<AuthResponse['data']> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return data.data;
}

export async function registerRequest(input: {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  passwordConfirm: string;
}): Promise<AuthResponse['data']> {
  const { data } = await api.post<AuthResponse>('/auth/register', input);
  return data.data;
}

export async function meRequest(): Promise<AuthUser> {
  const { data } = await api.get<{ success: boolean; data: { user: AuthUser } }>('/auth/me');
  return data.data.user;
}

export async function logoutRequest(): Promise<void> {
  await api.post('/auth/logout');
}

export async function refreshRequest(): Promise<AuthResponse['data']> {
  const { data } = await api.post<AuthResponse>('/auth/refresh');
  return data.data;
}
