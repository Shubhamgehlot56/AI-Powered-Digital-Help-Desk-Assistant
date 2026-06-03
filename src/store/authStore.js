import { create } from "zustand";
import API from "../api";
import {
  setAccessToken,
  clearAccessToken,
  getAccessToken,
} from "../utils/authStorage";

const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  initAuth: async () => {
    const token = getAccessToken();

    if (!token) {
      set({ loading: false });
      return;
    }

    try {
      const res = await API.get("/auth/me");
      // console.log(res.data)
      set({ user: res.data, loading: false });
    } catch (err) {
      clearAccessToken();
      set({ user: null, loading: false });
    }
  },

  login: (data) => {
    setAccessToken(data.accessToken);
    set({ user: data.user });
  },

  logout: () => {
    clearAccessToken();
    set({ user: null });
  }
}));

export default useAuthStore;