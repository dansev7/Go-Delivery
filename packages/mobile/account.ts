import type { createApi } from './api';

export type User = { user_id: number; name: string; email: string; role: string; phone_number: string | null; address: string | null; metadata?: { theme?: { app?: string } } | null };
export type Account = ReturnType<typeof createAccount>;

/** Signing in and changing one's own details, the same for every role */
export const createAccount = (api: ReturnType<typeof createApi>) => ({
  signIn: async (email: string, password: string) =>
    (await api.post<{ token: string; user: User }>('/users/login', { email: email.trim(), password })).data,
  getProfile: async () => (await api.get<{ data: { user: User } }>('/users/profile')).data.data.user,
  saveProfile: (user: User) =>
    api.put(`/users/update/${user.user_id}`, { name: user.name.trim(), phone_number: user.phone_number, address: user.address }),
  addPhone: (token: string) => api.put('/users/push-token', { token }),
  removePhone: (token: string) => api.delete('/users/push-token', { data: { token } }),
  /** The theme of the phone apps. The websites keep their own. */
  saveTheme: (theme: string) => api.put('/users/preferences', { client: 'app', theme }),
  changePassword: (userId: number, previousPassword: string, newPassword: string) =>
    api.post(`/users/${userId}/change-password`, { previousPassword, newPassword }),
});

export { SUPPORT } from './support';
