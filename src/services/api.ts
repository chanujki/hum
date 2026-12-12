import type { ChatMessage, ChatSource, JarvisResponse, WeatherData } from "../types/humu";

let configuredBackendUrl = "";
const envDefaultBackendUrl = normalizeBackendUrl(
  typeof import.meta !== "undefined" ? import.meta.env?.VITE_API_BASE_URL : ""
);

export function isNativeAppContext(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (w.Capacitor?.isNativePlatform?.()) return true;
  if (window.location.protocol === "capacitor:") return true;
  return window.location.hostname === "localhost" && !window.location.port;
}

export function getActiveBackendBaseUrl(): string {
  if (configuredBackendUrl) return configuredBackendUrl;
  if (envDefaultBackendUrl && isNativeAppContext()) return envDefaultBackendUrl;
  return "";
}

export function isVercelBackendHost(urlOverride?: string): boolean {
  const target =
    urlOverride !== undefined ? normalizeBackendUrl(urlOverride) : getActiveBackendBaseUrl();
  if (!target) return false;
  try {
    const hostname = new URL(target).hostname.toLowerCase();
    return hostname === "vercel.app" || hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

export function normalizeBackendUrl(raw?: string): string {
  let trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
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

async function fetchJsonSafe<T>(
  path: string,
  init: RequestInit | undefined,
  fallbackError: string,
  overrideBaseUrl?: string
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl =
    overrideBaseUrl !== undefined ? normalizeBackendUrl(overrideBaseUrl) : getActiveBackendBaseUrl();

  if (!baseUrl && isNativeAppContext()) {
    throw new Error(
      "APK-র সাথে সার্ভার URL যুক্ত করা নেই। Settings > Hosted backup server (APK)-এ আপনার Publish করা অ্যাপের URL বসিয়ে Save করুন।"
    );
  }

  const endpoint = baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;

  let res: Response;
  try {
    res = await fetch(endpoint, init);
  } catch {
    throw new Error(
      baseUrl
        ? `সার্ভারের সাথে সংযোগ পাওয়া যায়নি (${baseUrl})। ইন্টারনেট বা URL পরীক্ষা করুন।`
        : "সার্ভারের সাথে সংযোগ পাওয়া যায়নি। আপনার ইন্টারনেট সংযোগ পরীক্ষা করুন।"
    );
  }

  const rawText = await res.text();
  let data: (T & { error?: string }) | null = null;
  try {
    data = rawText ? (JSON.parse(rawText) as T & { error?: string }) : null;
  } catch {
    if (isNativeAppContext()) {
      throw new Error(
        "APK থেকে সঠিক সার্ভার উত্তর পাওয়া যায়নি। Settings > Hosted backup server (APK)-এ আপনার আসল Publish URL বসান।"
      );
    }
    throw new Error(fallbackError);
  }

  if (!res.ok) {
    throw new Error(data?.error || fallbackError);
  }

  if (!data) {
    throw new Error(fallbackError);
  }

  return data;
}

function wmoToConditionClient(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: "Clear sky", icon: "sun" };
  if (code <= 2) return { condition: "Partly cloudy", icon: "sun-cloud" };
  if (code === 3) return { condition: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { condition: "Foggy", icon: "fog" };
  if (code >= 51 && code <= 57) return { condition: "Drizzle", icon: "drizzle" };
  if (code >= 61 && code <= 67) return { condition: "Rain", icon: "rain" };
  if (code >= 71 && code <= 77) return { condition: "Snow", icon: "snow" };
  if (code >= 80 && code <= 82) return { condition: "Rain showers", icon: "rain" };
  if (code >= 95) return { condition: "Thunderstorm", icon: "storm" };
  return { condition: "Mild", icon: "cloud-sun" };
}

export async function checkBackendHealth(customUrl?: string): Promise<{
  ok: boolean;
  service?: string;
  timestamp?: string;
}> {
  const override = customUrl !== undefined ? normalizeBackendUrl(customUrl) : undefined;
  const data = await fetchJsonSafe<{
    ok: boolean;
    service?: string;
    timestamp?: string;
  }>("/api/health", { method: "GET" }, "ব্যাকএন্ড সার্ভারের সাথে সংযোগ পাওয়া যায়নি।", override);

  if (!data?.ok) {
    throw new Error("ব্যাকএন্ড সার্ভারের সাথে সংযোগ পাওয়া যায়নি।");
  }
  return data;
}

export async function checkAvailableModels(customUrl?: string): Promise<{
  ok: boolean;
  brainModel: { id: string; status: "ready" | "fallback" | "error"; detail: string };
  liveVoiceModel: { id: string; status: "ready" | "error"; detail: string };
  naturalTtsModel: { id: string; status: "ready" | "error"; detail: string };
}> {
  const override = customUrl !== undefined ? normalizeBackendUrl(customUrl) : undefined;
  return fetchJsonSafe(
    "/api/models/check",
    { method: "GET" },
    "মডেল পরীক্ষা করা যায়নি।",
    override
  );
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

  // If APK has no backend configured yet, fetch live Open-Meteo directly client-side
  if (!getActiveBackendBaseUrl() && isNativeAppContext()) {
    let lat = params?.lat;
    let lon = params?.lon;
    let locationName = params?.location || "";

    if (typeof lat !== "number" || typeof lon !== "number") {
      try {
        const ipRes = await fetch("https://ipapi.co/json/");
        if (ipRes.ok) {
          const ipData = (await ipRes.json()) as {
            latitude?: number;
            longitude?: number;
            city?: string;
            country_name?: string;
          };
          if (typeof ipData.latitude === "number" && typeof ipData.longitude === "number") {
            lat = ipData.latitude;
            lon = ipData.longitude;
            if (!locationName) {
              locationName = [ipData.city, ipData.country_name].filter(Boolean).join(", ");
            }
          }
        }
      } catch {
        // Fallback coordinates unavailable
      }
    }

    if (typeof lat !== "number" || typeof lon !== "number") {
      throw new Error("Location unavailable. Enable GPS or select your city in Weather settings.");
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&timezone=auto`
    );
    if (!weatherRes.ok) {
      throw new Error("Unable to load live weather.");
    }
    const raw = (await weatherRes.json()) as {
      timezone?: string;
      current?: {
        temperature_2m: number;
        relative_humidity_2m: number;
        apparent_temperature: number;
        weather_code: number;
        wind_speed_10m: number;
        is_day: number;
        time: string;
      };
    };
    if (!raw.current) {
      throw new Error("Unable to load live weather.");
    }
    const { condition, icon } = wmoToConditionClient(raw.current.weather_code);
    return {
      location: locationName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      latitude: lat,
      longitude: lon,
      temperatureC: Math.round(raw.current.temperature_2m),
      feelsLikeC: Math.round(raw.current.apparent_temperature),
      humidity: raw.current.relative_humidity_2m,
      windKmh: Math.round(raw.current.wind_speed_10m),
      weatherCode: raw.current.weather_code,
      condition,
      icon,
      isDay: raw.current.is_day === 1,
      observedAt: raw.current.time,
      timezone: raw.timezone || "local",
    };
  }

  return fetchJsonSafe<WeatherData>(
    `/api/weather?${qs.toString()}`,
    undefined,
    "Unable to load live weather."
  );
}

export async function searchWeatherCities(query: string): Promise<
  Array<{ id: number; name: string; label: string; latitude: number; longitude: number }>
> {
  if (!getActiveBackendBaseUrl() && isNativeAppContext()) {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`
    );
    if (!res.ok) {
      throw new Error("City search failed.");
    }
    const data = (await res.json()) as {
      results?: Array<{
        id: number;
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    return (data.results || []).map((r) => ({
      id: r.id,
      name: r.name,
      label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
    }));
  }

  const data = await fetchJsonSafe<{
    results?: Array<{
      id: number;
      name: string;
      label: string;
      latitude: number;
      longitude: number;
    }>;
  }>(`/api/weather/search?q=${encodeURIComponent(query)}`, undefined, "City search failed.");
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
  return fetchJsonSafe(
    "/api/chat",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        history: payload.history?.map((m) => ({ role: m.role, text: m.text })),
      }),
    },
    "Failed to contact HUMU AI."
  );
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
  return fetchJsonSafe<JarvisResponse>(
    "/api/jarvis",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Jarvis command processing failed."
  );
}

export async function fetchProactiveCheckIn(payload: {
  userName?: string;
  language?: "auto" | "en" | "bn";
  localTime?: string;
  weatherSummary?: string;
}): Promise<{ message: string; lang: "bn" | "en" }> {
  return fetchJsonSafe(
    "/api/checkin",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Check-in failed."
  );
}

export async function searchInternet(payload: {
  query: string;
  language?: string;
}): Promise<{ answer: string; sources: ChatSource[] }> {
  return fetchJsonSafe(
    "/api/search",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Internet search failed."
  );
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
  return fetchJsonSafe(
    "/api/translate",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Translation failed."
  );
}

export async function generateForgeOutput(payload: {
  mode: string;
  prompt: string;
  tone: string;
  language: string;
}): Promise<{ output: string }> {
  return fetchJsonSafe(
    "/api/forge",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "AI Forge generation failed."
  );
}

export async function generateSpeechAudio(payload: {
  text: string;
  lang?: "bn" | "en";
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return fetchJsonSafe(
    "/api/tts",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Speech generation failed."
  );
}

export async function transcribeAudio(payload: {
  audioBase64: string;
  mimeType: string;
  langHint?: string;
}): Promise<{ transcript: string }> {
  return fetchJsonSafe(
    "/api/transcribe",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Audio transcription failed."
  );
}
