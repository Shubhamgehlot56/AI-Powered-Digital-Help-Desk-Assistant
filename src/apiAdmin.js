import axios from "axios";
import {
  getAccessToken1,
  setAccessToken1,
  clearAccessToken1,
} from "./utils/adminauthStorage";

const APL = axios.create({
  baseURL: "http://localhost:8000",
});

// attach token
APL.interceptors.request.use((config) => {
  const token = getAccessToken1();
  // console.log(token)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// refresh logic
APL.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url.includes("/admin-auth/refresh")) {
      originalRequest._retry = true;

      try {
        const res = await APL.post("/admin-auth/refresh"); // ✅ use same instance

        setAccessToken1(res.data.accessToken);

        originalRequest.headers.Authorization =
          `Bearer ${res.data.accessToken}`;

        return APL(originalRequest); // ✅ retry correctly
      } catch (err) {
        clearAccessToken1();
        window.location.href = "/adminLogin";
      }
    }

    return Promise.reject(error);
  }
);

export default APL;