export const setAccessToken1 = (access_token1) => {
  localStorage.setItem("accessToken1", access_token1);
};

export const getAccessToken1 = () => {
  return localStorage.getItem("accessToken1");
};

export const clearAccessToken1 = () => {
  localStorage.removeItem("accessToken1");
};