import axios from "axios";
import { createClient } from "@supabase/supabase-js";
export const web = new URL(
  process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000",
).origin;
export const assetUrl = (path: string) =>
  path.startsWith("/") ? web + path : path;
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
async function compress(file: File) {
  if (file.size < 450000 || !["image/jpeg", "image/png"].includes(file.type))
    return file;
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.88),
  );
  return blob && blob.size < file.size
    ? new File([blob], file.name, { type: blob.type })
    : file;
}
export async function upload(source: File, folder = "gallery") {
  const file = await compress(source);
  const { data } = await api.post("/upload", {
    type: file.type,
    size: file.size,
    name: file.name,
    folder,
  });
  if (demo)
    await api.put("/local/" + data.path, file, {
      headers: { "Content-Type": file.type },
    });
  else {
    if (!auth) throw Error("Google login required");
    const { error } = await auth.storage
      .from(data.bucket)
      .uploadToSignedUrl(data.path, data.token, file);
    if (error) throw error;
    const response = await api.post<{ url: string }>("/media/complete", {
      path: data.path,
    });
    return response.data.url;
  }
  return data.url as string;
}
