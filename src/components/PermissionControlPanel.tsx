import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Database,
  MapPin,
  Mic,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import type { UserSettings } from "../types/humu";
import { explainDeviceError } from "../utils/diagnostics";

type PermState = "granted" | "prompt" | "denied" | "unsupported";

interface PermissionControlPanelProps {
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  onRefreshWeather?: () => void;
  onOpenCameraScreen?: () => void;
}

interface PermStatuses {
  microphone: PermState;
  camera: PermState;
  screen: PermState;
  wakeLock: PermState;
  geolocation: PermState;
  notifications: PermState;
  clipboard: PermState;
  storage: PermState;
  audioUnlocked: boolean;
}

async function queryBrowserPermission(name: string): Promise<PermState> {
  try {
    if (!("permissions" in navigator) || !navigator.permissions?.query) {
      return "prompt";
    }
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    });
    return status.state as PermState;
  } catch {
    return "prompt";
  }
}

export function PermissionControlPanel({
  settings,
  setSettings,
  onRefreshWeather,
  onOpenCameraScreen,
}: PermissionControlPanelProps) {
  const hasDisplayMedia =
    typeof navigator !== "undefined" &&
    Boolean(
      (
        navigator.mediaDevices as MediaDevices & {
          getDisplayMedia?: unknown;
        }
      )?.getDisplayMedia
    );

  const hasWakeLock =
    typeof navigator !== "undefined" && "wakeLock" in navigator;

  const [statuses, setStatuses] = useState<PermStatuses>({
    microphone: "prompt",
    camera: "prompt",
    screen: hasDisplayMedia ? "prompt" : "unsupported",
    wakeLock: hasWakeLock ? "prompt" : "unsupported",
    geolocation: "prompt",
    notifications:
      "Notification" in window
        ? Notification.permission === "default"
          ? "prompt"
          : (Notification.permission as PermState)
        : "unsupported",
    clipboard: "prompt",
    storage: "storage" in navigator ? "prompt" : "unsupported",
    audioUnlocked: false,
  });

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "warn"; text: string } | null>(null);
  const [itemDiagnostics, setItemDiagnostics] = useState<Record<string, string>>({});

  const refreshAllStatuses = useCallback(async () => {
    const [mic, cam, geo, clip] = await Promise.all([
      queryBrowserPermission("microphone"),
      queryBrowserPermission("camera"),
      queryBrowserPermission("geolocation"),
      queryBrowserPermission("clipboard-write"),
    ]);

    let storageState: PermState = "unsupported";
    if ("storage" in navigator && navigator.storage?.persisted) {
      try {
        const persisted = await navigator.storage.persisted();
        storageState = persisted ? "granted" : "prompt";
      } catch {
        storageState = "prompt";
      }
    }

    const notif: PermState =
      "Notification" in window
        ? Notification.permission === "default"
          ? "prompt"
          : (Notification.permission as PermState)
        : "unsupported";

    setStatuses((prev) => ({
      ...prev,
      microphone: mic,
      camera: cam,
      screen: hasDisplayMedia ? prev.screen : "unsupported",
      wakeLock: hasWakeLock ? prev.wakeLock : "unsupported",
      geolocation: geo,
      notifications: notif,
      clipboard: clip,
      storage: storageState,
    }));
  }, [hasDisplayMedia, hasWakeLock]);

  useEffect(() => {
    refreshAllStatuses();
  }, [refreshAllStatuses]);

  const setItemError = (key: string, msg: string | null) => {
    setItemDiagnostics((prev) => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const unlockSpeakerAudio = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => undefined);
        }
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        window.setTimeout(() => {
          ctx.close().catch(() => undefined);
        }, 250);
      }
      setStatuses((p) => ({ ...p, audioUnlocked: true }));
      setItemError("audio", null);
      setFeedback({ type: "ok", text: "স্পিকার সাউন্ড এবং অটো-প্লে আনলক হয়েছে।" });
    } catch {
      const reason =
        "ব্রাউজার অটো-সাউন্ড আটকে রেখেছে — স্ক্রিনে একবার ট্যাপ করে আবার চালু করুন।";
      setItemError("audio", reason);
      setFeedback({ type: "warn", text: reason });
    }
  }, []);

  const requestMic = useCallback(async () => {
    setBusyKey("microphone");
    setFeedback(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatuses((p) => ({ ...p, microphone: "unsupported" }));
        const msg = explainDeviceError("microphone", new Error("Unsupported"));
        setItemError("microphone", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, microphone: "granted" }));
      setItemError("microphone", null);
      setFeedback({ type: "ok", text: "মাইক্রোফোন পারমিশন সফলভাবে চালু হয়েছে!" });
    } catch (err) {
      const state = await queryBrowserPermission("microphone");
      const nextState = state === "granted" ? "granted" : "denied";
      setStatuses((p) => ({ ...p, microphone: nextState }));
      const msg = explainDeviceError("microphone", err);
      setItemError("microphone", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const requestCamera = useCallback(async () => {
    setBusyKey("camera");
    setFeedback(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatuses((p) => ({ ...p, camera: "unsupported" }));
        const msg = explainDeviceError("camera", new Error("Unsupported"));
        setItemError("camera", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, camera: "granted" }));
      setItemError("camera", null);
      setFeedback({ type: "ok", text: "ক্যামেরা পারমিশন সফলভাবে চালু হয়েছে!" });
    } catch (err) {
      const state = await queryBrowserPermission("camera");
      setStatuses((p) => ({
        ...p,
        camera: state === "granted" ? "granted" : "denied",
      }));
      const msg = explainDeviceError("camera", err);
      setItemError("camera", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const requestScreen = useCallback(async () => {
    setBusyKey("screen");
    setFeedback(null);
    try {
      const md = navigator.mediaDevices as MediaDevices & {
        getDisplayMedia?: (opts: MediaStreamConstraints) => Promise<MediaStream>;
      };
      if (!md?.getDisplayMedia) {
        setStatuses((p) => ({ ...p, screen: "unsupported" }));
        const msg = explainDeviceError("screen", new Error("Unsupported"));
        setItemError("screen", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const stream = await md.getDisplayMedia({ video: true, audio: false });
      stream.getTracks().forEach((t) => t.stop());
      setStatuses((p) => ({ ...p, screen: "granted" }));
      setItemError("screen", null);
      setFeedback({
        type: "ok",
        text: "স্ক্রিন পারমিশন পাওয়া গেছে! স্ক্রিন স্ক্যান বা শেয়ার এখন সক্রিয় আছে।",
      });
    } catch (err) {
      const isUnsupported = !hasDisplayMedia;
      const isCancelled = err instanceof DOMException && err.name === "AbortError";
      setStatuses((p) => ({
        ...p,
        screen: isUnsupported ? "unsupported" : isCancelled ? "prompt" : "denied",
      }));
      const msg = explainDeviceError("screen", err);
      setItemError("screen", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, [hasDisplayMedia]);

  const requestWakeLock = useCallback(async () => {
    setBusyKey("wakeLock");
    setFeedback(null);
    try {
      const navWithWakeLock = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (!navWithWakeLock.wakeLock) {
        setStatuses((p) => ({ ...p, wakeLock: "unsupported" }));
        const msg = "এই ব্রাউজারে Screen Keep-Awake (Wake Lock) সাপোর্ট নেই।";
        setItemError("wakeLock", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const lock = await navWithWakeLock.wakeLock.request("screen");
      await lock.release().catch(() => undefined);
      setStatuses((p) => ({ ...p, wakeLock: "granted" }));
      setSettings((p) => ({ ...p, keepScreenAwake: true }));
      setItemError("wakeLock", null);
      setFeedback({
        type: "ok",
        text: "স্ক্রিন চালু রাখার (Keep Screen Awake) পারমিশন সক্রিয় হয়েছে!",
      });
    } catch (err) {
      setStatuses((p) => ({ ...p, wakeLock: "denied" }));
      const msg = explainDeviceError("wakeLock", err);
      setItemError("wakeLock", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, [setSettings]);

  const requestLocation = useCallback(async () => {
    setBusyKey("geolocation");
    setFeedback(null);
    if (!("geolocation" in navigator)) {
      setStatuses((p) => ({ ...p, geolocation: "unsupported" }));
      const msg = "এই ডিভাইস বা ব্রাউজারে লোকেশন (GPS) সাপোর্ট নেই।";
      setItemError("geolocation", msg);
      setFeedback({ type: "warn", text: msg });
      setBusyKey(null);
      return;
    }
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setStatuses((p) => ({ ...p, geolocation: "granted" }));
          setItemError("geolocation", null);
          setFeedback({
            type: "ok",
            text: "লোকেশন পারমিশন চালু হয়েছে—লাইভ আবহাওয়া আপডেট হচ্ছে!",
          });
          onRefreshWeather?.();
          resolve();
        },
        (err) => {
          setStatuses((p) => ({ ...p, geolocation: "denied" }));
          const msg = explainDeviceError("location", err);
          setItemError("geolocation", msg);
          setFeedback({ type: "warn", text: msg });
          resolve();
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
    setBusyKey(null);
  }, [onRefreshWeather]);

  const requestNotifications = useCallback(async () => {
    setBusyKey("notifications");
    setFeedback(null);
    try {
      if (!("Notification" in window)) {
        setStatuses((p) => ({ ...p, notifications: "unsupported" }));
        const msg = "এই ব্রাউজারে নোটিফিকেশন API সাপোর্ট নেই।";
        setItemError("notifications", msg);
        setFeedback({ type: "warn", text: msg });
        return;
      }
      const res = await Notification.requestPermission();
      const mapped: PermState = res === "default" ? "prompt" : (res as PermState);
      setStatuses((p) => ({ ...p, notifications: mapped }));
      if (res === "granted") {
        setSettings((p) => ({ ...p, notificationReadAllowed: true }));
        setItemError("notifications", null);
        setFeedback({ type: "ok", text: "নোটিফিকেশন ও অ্যালার্ম পারমিশন চালু হয়েছে!" });
      } else {
        const msg = explainDeviceError("notifications", new Error("Denied"));
        setItemError("notifications", msg);
        setFeedback({ type: "warn", text: msg });
      }
    } finally {
      setBusyKey(null);
    }
  }, [setSettings]);

  const requestClipboardAndStorage = useCallback(async () => {
    setBusyKey("clipboard");
    setFeedback(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText("HUMU AI Ready");
        setStatuses((p) => ({ ...p, clipboard: "granted" }));
        setItemError("clipboard", null);
      } else {
        setStatuses((p) => ({ ...p, clipboard: "unsupported" }));
      }
      if ("storage" in navigator && navigator.storage?.persist) {
        const persisted = await navigator.storage.persist();
        setStatuses((p) => ({
          ...p,
          storage: persisted ? "granted" : "prompt",
        }));
      }
      setFeedback({
        type: "ok",
        text: "ক্লিপবোর্ড কপি-পেস্ট এবং সেভ ডেটা পারমিশন চালু হয়েছে!",
      });
    } catch (err) {
      setStatuses((p) => ({ ...p, clipboard: "denied" }));
      const msg = explainDeviceError("clipboard", err);
      setItemError("clipboard", msg);
      setFeedback({ type: "warn", text: msg });
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleEnableAll = async () => {
    setBusyKey("all");
    setFeedback(null);
    unlockSpeakerAudio();
    await requestMic();
    await requestCamera();
    await requestLocation();
    await requestNotifications();
    if (hasWakeLock) {
      await requestWakeLock();
    }
    await requestClipboardAndStorage();
    await refreshAllStatuses();
    setBusyKey(null);
    setFeedback({
      type: "ok",
      text: "সব মূল পারমিশন চেক সম্পন্ন হয়েছে! স্ক্রিন শেয়ার প্রয়োজন হলে নিচে Screen Control সারি ট্যাপ করুন।",
    });
  };

  const renderStatusLabel = (state: PermState | boolean, extraDesc: string) => {
    if (state === true || state === "granted") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>On · {extraDesc}</span>
        </span>
      );
    }
    if (state === "denied") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-rose-300">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Blocked · ট্যাপ করে সমাধান দেখুন</span>
        </span>
      );
    }
    if (state === "unsupported") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>সাপোর্ট নেই · বিকল্প দেখুন</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-purple-200/75">
        <span>Off · ট্যাপ করে চালু করুন ({extraDesc})</span>
      </span>
    );
  };

  const permissionRows: Array<{
    key: string;
    title: string;
    subtitleHint: string;
    icon: typeof Mic;
    state: PermState | boolean;
    onEnable: () => void;
  }> = [
    {
      key: "screen",
      title: "Screen control & capture",
      subtitleHint: "স্ক্রিন শেয়ার ও পড়া",
      icon: Monitor,
      state: statuses.screen,
      onEnable: requestScreen,
    },
    {
      key: "microphone",
      title: "Microphone access",
      subtitleHint: "ভয়েস কল ও কথা বোঝা",
      icon: Mic,
      state: statuses.microphone,
      onEnable: requestMic,
    },
    {
      key: "camera",
      title: "Camera vision access",
      subtitleHint: "ছবি ও লেখা স্ক্যান",
      icon: Camera,
      state: statuses.camera,
      onEnable: requestCamera,
    },
    {
      key: "notifications",
      title: "Notification access (Phone monitor)",
      subtitleHint: "অ্যালার্ম ও রিমাইন্ডার",
      icon: Bell,
      state:
        statuses.notifications === "granted" && settings.notificationReadAllowed
          ? "granted"
          : statuses.notifications,
      onEnable: requestNotifications,
    },
    {
      key: "geolocation",
      title: "Location & Weather GPS",
      subtitleHint: "এলাকার সঠিক আবহাওয়া",
      icon: MapPin,
      state: statuses.geolocation,
      onEnable: requestLocation,
    },
    {
      key: "wakeLock",
      title: "Keep running & screen awake",
      subtitleHint: "কলের সময় স্ক্রিন অন",
      icon: Smartphone,
      state: statuses.wakeLock,
      onEnable: requestWakeLock,
    },
    {
      key: "audio",
      title: "Speaker output unlock",
      subtitleHint: "হুমাইরার ভয়েস প্লে",
      icon: Volume2,
      state: statuses.audioUnlocked,
      onEnable: unlockSpeakerAudio,
    },
    {
      key: "clipboard",
      title: "Clipboard & local storage",
      subtitleHint: "কপি ও ডেটা সংরক্ষণ",
      icon: ClipboardCheck,
      state:
        statuses.clipboard === "granted" || statuses.storage === "granted"
          ? "granted"
          : statuses.clipboard,
      onEnable: requestClipboardAndStorage,
    },
  ];

  const activeBlockers: string[] = [];
  if (!navigator.onLine) {
    activeBlockers.push(
      "ইন্টারনেট সংযোগ বন্ধ — তাই ভয়েস কল, চ্যাট, সার্চ ও আবহাওয়া আপডেট হচ্ছে না।"
    );
  }
  if (statuses.microphone === "denied") {
    activeBlockers.push(
      "Microphone ব্লক করা আছে — তাই মুখে কথা বলা যাচ্ছে না। অ্যাড্রেস বারের 🔒 আইকন থেকে Microphone Allow করুন।"
    );
  }
  if (statuses.camera === "denied") {
    activeBlockers.push(
      "Camera ব্লক করা আছে — তাই সরাসরি ক্যামেরা খুলছে না। 🔒 আইকন থেকে Camera Allow করুন অথবা Gallery ব্যবহার করুন।"
    );
  }
  if (statuses.screen === "denied") {
    activeBlockers.push(
      "Screen Permission ব্লক করা আছে — তাই স্ক্রিন শেয়ার করে দেখা যাচ্ছে না।"
    );
  } else if (statuses.screen === "unsupported") {
    activeBlockers.push(
      "Screen Capture এই মোবাইল ব্রাউজারে সরাসরি সাপোর্ট নেই — তবে স্ক্রিনশট তুলে Camera > Gallery থেকে দেখালে আমি স্ক্রিন পড়ে দেব।"
    );
  }
  if (statuses.geolocation === "denied") {
    activeBlockers.push(
      "Location/GPS বন্ধ আছে — তাই নিজ এলাকার আবহাওয়া স্বয়ংক্রিয়ভাবে পাওয়া যাচ্ছে না।"
    );
  }
  if (statuses.notifications === "denied") {
    activeBlockers.push(
      "Notification ব্লক করা আছে — তাই ব্যাকগ্রাউন্ড রিমাইন্ডার বা অ্যালার্ট দেখাবে না।"
    );
  }

  return (
    <section id="humu-permissions-hub" className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-purple-200/85">
          <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
          <span>Phone Control &amp; Permissions</span>
        </div>

        <button
          type="button"
          onClick={refreshAllStatuses}
          className="min-h-[36px] px-3 rounded-xl text-xs font-semibold text-purple-200 hover:text-white hover:bg-white/[0.06] flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Primary Action Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busyKey === "all"}
          onClick={handleEnableAll}
          className="min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 hover:brightness-110 text-white text-sm font-bold shadow-[0_8px_24px_rgba(139,92,246,0.32)] cursor-pointer transition-all disabled:opacity-60"
        >
          {busyKey === "all" ? "পারমিশন চেক হচ্ছে..." : "সব পারমিশন একসাথে চালু করুন"}
        </button>

        {onOpenCameraScreen && (
          <button
            type="button"
            onClick={onOpenCameraScreen}
            className="min-h-[48px] px-5 rounded-2xl bg-[#0d0924]/92 hover:bg-white/[0.07] border border-purple-400/25 text-violet-200 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Monitor className="w-4 h-4" />
            <span>স্ক্রিন / ক্যামেরা ভিশন খুলুন</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed border ${
            feedback.type === "ok"
              ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-100"
              : "bg-amber-500/12 border-amber-400/35 text-amber-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {activeBlockers.length > 0 && (
        <div className="rounded-2xl p-4 bg-rose-500/10 border border-rose-400/30 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-200">
            <Database className="w-4 h-4 shrink-0" />
            <span>বর্তমানে যেসব কারণে কাজ আটকাতে পারে ({activeBlockers.length}):</span>
          </div>
          <ul className="space-y-1.5 text-xs text-rose-100/90 leading-relaxed pl-1">
            {activeBlockers.map((msg, idx) => (
              <li key={idx}>• {msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Clean Grouped Native List Rows */}
      <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 shadow-[0_12px_36px_rgba(6,4,20,0.55)] overflow-hidden divide-y divide-purple-400/12">
        {permissionRows.map((row) => {
          const Icon = row.icon;
          const isBusy = busyKey === row.key;
          const specificError = itemDiagnostics[row.key];

          return (
            <div key={row.key}>
              <button
                type="button"
                disabled={isBusy}
                onClick={row.onEnable}
                className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer disabled:opacity-60"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white leading-tight truncate">
                      {row.title}
                    </p>
                    <div className="mt-1 truncate">
                      {renderStatusLabel(row.state, row.subtitleHint)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isBusy ? (
                    <span className="text-xs font-semibold text-violet-300">...</span>
                  ) : (
                    <ChevronRight className="w-5 h-5 text-purple-200/70" />
                  )}
                </div>
              </button>

              {specificError && (
                <div className="px-4 pb-3.5 pt-1 text-xs text-amber-200/95 leading-relaxed bg-[#070518]/65">
                  {specificError}
                </div>
              )}
            </div>
          );
        })}

        {/* Confirm Sensitive Phone Actions Switch Row */}
        <div className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white leading-tight">
                Confirm sensitive actions
              </p>
              <p className="text-xs text-purple-200/75 mt-0.5 leading-snug">
                কল বা হিস্ট্রি ডিলিট করার আগে অনুমতি চাইবে
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.jarvisConfirmSensitive}
            aria-label="Confirm sensitive actions"
            onClick={() =>
              setSettings((p) => ({
                ...p,
                jarvisConfirmSensitive: !p.jarvisConfirmSensitive,
              }))
            }
            className="min-h-[44px] min-w-[52px] flex items-center justify-end cursor-pointer shrink-0"
          >
            <span
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                settings.jarvisConfirmSensitive
                  ? "bg-violet-500 justify-end"
                  : "bg-[#1a153a] border border-purple-400/25 justify-start"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full transition-colors ${
                  settings.jarvisConfirmSensitive ? "bg-white" : "bg-purple-300/60"
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
