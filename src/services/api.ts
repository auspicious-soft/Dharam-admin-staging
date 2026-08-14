import axios from "axios";

const API = axios.create({
  baseURL: "https://staging-api.vcareprojectmanagement.com/api",
  // baseURL: "https://api-prod.vcareprojectmanagement.com/api",
  // baseURL: "http://192.168.1.38:8001/api",
  // baseURL: "http://localhost:8001/api",
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");

 if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default API;