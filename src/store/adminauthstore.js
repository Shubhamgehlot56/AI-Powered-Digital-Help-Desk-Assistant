import { create } from "zustand";
import APL from "../apiAdmin";
import {
  setAccessToken1,
  clearAccessToken1,
  getAccessToken1,
} from "../utils/adminauthStorage";

const useAuthStore1 = create((set) => ({
  admin: null,
  loading1: true,

  initAuth: async () => {
    const token = getAccessToken1();

    if (!token) {
      set({ loading1: false });
      return;
    }

    try {
      const res = await APL.get("/admin/me");
      // console.log(res.data)
      set({ admin: res.data, loading1: false });
    } catch (err) {
      clearAccessToken1();
      set({ admin: null, loading1: false });
    }
  },

  login: (data) => {
    setAccessToken1(data.accessToken1);
    set({ admin: data.admin });
  },

  logout: () => {
    clearAccessToken1();
    set({ admin: null });
  }
}));

export default useAuthStore1;