import axios from "axios";
import { createClient } from "@supabase/supabase-js";
export const demo =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_LOCAL_DEMO === "true";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const auth = !demo && url && key ? createClient(url, key) : null;
export const api = axios.create({
  baseURL:
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002") + "/admin",
  timeout: 15000,
});
api.interceptors.request.use(async (config) => {
  const token = demo
    ? "local-demo"
    : (await auth?.auth.getSession())?.data.session?.access_token;
  if (!token) throw Error("กรุณาเข้าสู่ระบบ");
  config.headers.Authorization = "Bearer " + token;
  return config;
});
export function message(e: unknown) {
  return axios.isAxiosError(e)
    ? e.response?.data?.error || e.message
    : String(e);
}
export async function upload(file: File) {
  const { data } = await api.post("/upload", {
    type: file.type,
    size: file.size,
  });
  if (demo)
    await api.put("/local/" + data.path, file, {
      headers: { "Content-Type": file.type },
    });
  else {
    if (!auth) throw Error("Google login required");
    const { error } = await auth.storage
      .from("portfolio")
      .uploadToSignedUrl(data.path, data.token, file);
    if (error) throw error;
  }
  return data.url as string;
}
