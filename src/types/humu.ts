export type AppScreen =
  | "home"
  | "chat"
  | "voice"
  | "camera"
  | "jarvis"
  | "settings"
  | "more"
  | "search"
  | "translator"
  | "forge"
  | "phone_control"
  | "notes"
  | "history"
  | "help"
  | "about";

export type AssistantState =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "mic_unavailable";

export type AvatarPresetId =
  | "humu_portrait"
  | "celestial_halo"
  | "cyber_butterfly"
  | "quantum_prism"
  | "custom";

export type WallpaperPresetId =
  | "screenshot_bloom"
  | "reference_full"
  | "midnight_neon"
  | "custom";

export interface SavedContact {
  id: string;
  name: string;
  phone: string;
}

export interface WeatherData {
  location: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  condition: string;
  icon: string;
  isDay: boolean;
  observedAt: string;
  timezone: string;
}

export interface ChatSource {
  uri: string;
  title: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  imageUrl?: string;
  sources?: ChatSource[];
  timestamp: string;
  mode?: "chat" | "voice" | "camera" | "jarvis";
}

export interface HistoryEntry {
  id: string;
  category: "chat" | "voice" | "camera" | "jarvis" | "search" | "translator" | "forge";
  prompt: string;
  response: string;
  timestamp: string;
  imageUrl?: string;
  sources?: ChatSource[];
}

export interface NotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
}

export interface UserSettings {
  userName: string;
  personalMemory?: string;
  avatarId: AvatarPresetId;
  customAvatarDataUrl: string;
  wallpaperId: WallpaperPresetId;
  customWallpaperDataUrl: string;
  language: "auto" | "en" | "bn";
  speechLang: "bn-BD" | "en-US";
  alwaysOnMode: boolean;
  proactiveCheckInMinutes: number;
  contacts: SavedContact[];
  clock24h: boolean;
  tempUnit: "C" | "F";
  voiceRate: number;
  voicePitch: number;
  voiceVolume?: number;
  selectedVoiceName: string;
  humuVoiceId?: string;
  personality?: "friendly" | "sweet" | "playful" | "professional";
  aiResponseDepth?: "fast" | "balanced" | "deep";
  liveVoiceModel?: "auto" | "standard";
  brainModel?: "auto" | "lite";
  listenOnOpen?: boolean;
  wakeWordEnabled?: boolean;
  keepScreenAwake?: boolean;
  autoSpeakReplies: boolean;
  jarvisConfirmSensitive: boolean;
  notificationReadAllowed: boolean;
  ownerFacebookUrl?: string;
  backendServerUrl?: string;
  autoQuotaBackup?: boolean;
  manualWeatherCity?: {
    label: string;
    latitude: number;
    longitude: number;
  } | null;
}

export interface JarvisResponse {
  intent:
    | "phone_call"
    | "send_sms"
    | "open_app"
    | "device_action"
    | "internet_search"
    | "conversation";
  detectedLanguage: "bn" | "en";
  targetApp?: string;
  contactName?: string;
  phoneNumber?: string;
  smsBody?: string;
  deviceAction?: string;
  actionValue?: string;
  searchQuery?: string;
  requiresConfirmation: boolean;
  confirmationPrompt?: string;
  spokenReply: string;
  sources?: ChatSource[];
}

export interface AlarmItem {
  id: string;
  time24: string; // HH:MM
  label: string;
  enabled: boolean;
}

export type LiveVoicePhase =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface LiveToolAction {
  name: string;
  args: Record<string, unknown>;
}

export interface SmartNoteItem {
  id: string;
  title: string;
  content: string;
  done: boolean;
  createdAt: string;
}

