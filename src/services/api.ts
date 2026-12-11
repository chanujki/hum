import type { ChatMessage, ChatSource, JarvisResponse, WeatherData } from "../types/humu";

let configuredBackendUrl = "";
const envDefaultBackendUrl = normalizeBackendUrl(
  typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : ""
);

function isNativeAppContext(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (w.Capacitor?.isNativePlatform?.()) return true;
  if (window.location.protocol === "capacitor:") return true;
  return window.location.hostname === "localhost" && !window.location.port;
}

function getActiveBackendBaseUrl(): string {
  if (configuredBackendUrl) return configuredBackendUrl;
  if (envDefaultBackendUrl && isNativeAppContext()) return envDefaultBackendUrl;
  return "";
}

export function normalizeBackendUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

export function setConfiguredBackendUrl(raw?: string) {
  configuredBackendUrl = normalizeBackendUrl(raw);
}

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl = getActiveBackendBaseUrl();
  if (baseUrl) {
    return `${baseUrl}${normalizedPath}`;
  }
  return normalizedPath;
}

export function resolveLiveWsUrl(): string {
  const baseUrl = getActiveBackendBaseUrl();
  if (baseUrl) {
    const url = new URL(baseUrl);
    const wsProto = url.protocol === "https:" ? "wss:" : "ws:";
    const basePath = url.pathname.replace(/\/+$/, "");
    return `${wsProto}//${url.host}${basePath}/api/live`;
  }
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${window.location.host}/api/live`;
}

export async function checkBackendHealth(customUrl?: string): Promise<{
  ok: boolean;
  service?: string;
  timestamp?: string;
}> {
  const override = normalizeBackendUrl(customUrl);
  const endpoint = override ? `${override}/api/health` : resolveApiUrl("/api/health");
  const res = await fetch(endpoint, { method: "GET" });
  const data = await res.json();
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || "ব্যাকএন্ড সার্ভারের সাথে সংযোগ পাওয়া যায়নি।");
  }
  return data;
}

export async function checkAvailableModels(): Promise<{
  ok: boolean;
  brainModel: { id: string; status: "ready" | "fallback" | "error"; detail: string };
  liveVoiceModel: { id: string; status: "ready" | "error"; detail: string };
  naturalTtsModel: { id: string; status: "ready" | "error"; detail: string };
}> {
  const res = await fetch(resolveApiUrl("/api/models/check"), { method: "GET" });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "মডেল পরীক্ষা করা যায়নি।");
  }
  return data;
}

export async function fetchLiveWeather(params?: {
  lat?: number;
  lon?: number;
  location?: string;
}): Promise<WeatherData> {
  const qs = new URLSearchParams();
  if (typeof params?.lat === "number" && typeof params?.lon === "number") {
    qs.set("lat", String(params.lat));
    qs.set("lon", String(params.lon));
  }
  if (params?.location) {
    qs.set("location", params.location);
  }
  const res = await fetch(resolveApiUrl(`/api/weather?${qs.toString()}`));
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to load live weather.");
  }
  return data as WeatherData;
}

export async function searchWeatherCities(query: string): Promise<
  Array<{ id: number; name: string; label: string; latitude: number; longitude: number }>
> {
  const res = await fetch(resolveApiUrl(`/api/weather/search?q=${encodeURIComponent(query)}`));
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "City search failed.");
  }
  return data.results || [];
}

export async function sendChatMessage(payload: {
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  history?: ChatMessage[];
  userName?: string;
  personalMemory?: string;
  language?: "auto" | "en" | "bn";
  personality?: "friendly" | "sweet" | "playful" | "professional";
  aiResponseDepth?: "fast" | "balanced" | "deep";
  brainModel?: "auto" | "lite";
  useSearch?: boolean;
  voiceMode?: boolean;
}): Promise<{ reply: string; sources: ChatSource[] }> {
  const res = await fetch(resolveApiUrl("/api/chat"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      history: payload.history?.map((m) => ({ role: m.role, text: m.text })),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to contact HUMU AI.");
  }
  return data;
}

export async function sendJarvisCommand(payload: {
  command: string;
  userName?: string;
  personalMemory?: string;
  personality?: "friendly" | "sweet" | "playful" | "professional";
  brainModel?: "auto" | "lite";
  notificationPermissionGranted?: boolean;
  weatherSummary?: string;
  ownerFacebookUrl?: string;
  contacts?: Array<{ name: string; phone: string }>;
}): Promise<JarvisResponse> {
  const res = await fetch(resolveApiUrl("/api/jarvis"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Jarvis command processing failed.");
  }
  return data as JarvisResponse;
}

export async function fetchProactiveCheckIn(payload: {
  userName?: string;
  language?: "auto" | "en" | "bn";
  localTime?: string;
  weatherSummary?: string;
}): Promise<{ message: string; lang: "bn" | "en" }> {
  const res = await fetch(resolveApiUrl("/api/checkin"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Check-in failed.");
  }
  return data;
}

export async function searchInternet(payload: {
  query: string;
  language?: string;
}): Promise<{ answer: string; sources: ChatSource[] }> {
  const res = await fetch(resolveApiUrl("/api/search"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Internet search failed.");
  }
  return data;
}

export async function translateText(payload: {
  text: string;
  sourceLang: string;
  targetLang: string;
}): Promise<{
  translatedText: string;
  detectedSourceLanguage: string;
  pronunciationGuide?: string;
  culturalNote?: string;
}> {
  const res = await fetch(resolveApiUrl("/api/translate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Translation failed.");
  }
  return data;
}

export async function generateForgeOutput(payload: {
  mode: string;
  prompt: string;
  tone: string;
  language: string;
}): Promise<{ output: string }> {
  const res = await fetch(resolveApiUrl("/api/forge"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "AI Forge generation failed.");
  }
  return data;
}

export async function generateSpeechAudio(payload: {
  text: string;
  lang?: "bn" | "en";
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch(resolveApiUrl("/api/tts"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Speech generation failed.");
  }
  return data;
}

export async function transcribeAudio(payload: {
  audioBase64: string;
  mimeType: string;
  langHint?: string;
}): Promise<{ transcript: string }> {
  const res = await fetch(resolveApiUrl("/api/transcribe"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Audio transcription failed.");
  }
  return data;
}
