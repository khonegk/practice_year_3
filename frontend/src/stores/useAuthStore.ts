import { create } from 'zustand';
import { clearToken, getMe, getStoredToken, loginRequest, registerRequest, saveToken } from '../api';
import type { LoginData, RegisterData, User } from '../types';

interface AuthStore {
    token: string | null;
    user: User | null;
    login: (data: LoginData) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    loadUser: () => Promise<void>;
    logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
    token: getStoredToken(),
    user: null,
    login: async (data) => {
        const { access_token } = await loginRequest(data);
        saveToken(access_token);
        set({ token: access_token });
        const user = await getMe();
        set({ user });
    },
    register: async (data) => {
        const { access_token } = await registerRequest(data);
        saveToken(access_token);
        set({ token: access_token });
        set({ user: await getMe() });
    },
    loadUser: async () => {
        const user = await getMe();
        set({ user });
    },
    logout: () => {
        clearToken();
        set({ token: null, user: null });
    },
}));