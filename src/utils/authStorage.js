export const setAccessToken = (access_token) => {
  localStorage.setItem("accessToken", access_token);
};

export const getAccessToken = () => {
  return localStorage.getItem("accessToken");
};

export const clearAccessToken = () => {
  localStorage.removeItem("accessToken");
};