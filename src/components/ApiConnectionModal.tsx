import { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Cpu,
  Globe,
  Mic,
  PlugZap,
  RefreshCw,
  Server,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import {
  checkAvailableModels,
  checkBackendHealth,
  getActiveBackendBaseUrl,
  isNativeAppContext,
  normalizeBackendUrl,
  setConfiguredBackendUrl,
} from "../services/api";
import type { UserSettings } from "../types/humu";

export type ApiConnectionStatus = "checking" | "connected" | "offline";

interface ModelDiagnostic {
  ok: boolean;
  brainModel: { id: string; status: string; detail: string };
  liveVoiceModel: { id: string; status: string; detail: string };
  naturalTtsModel: { id: string; status: string; detail: string };
}

interface ApiConnectionModalProps {
  open: boolean;
  apiStatus: ApiConnectionStatus;
  lastError?: string | null;
  settings: UserSettings;
  setSettings: (val: UserSettings | ((prev: UserSettings) => UserSettings)) => void;
  onStatusChange: (status: ApiConnectionStatus, error?: string | null) => void;
  onClose: () => void;
  onReconnectVoice?: () => void;
  onSwitchToRestVoice?: () => void;
}

export function ApiConnectionModal({
  open,
  apiStatus,
  lastError,
  settings,
  setSettings,
  onStatusChange,
  onClose,
  onReconnectVoice,
  onSwitchToRestVoice,
}: ApiConnectionModalProps) {
  const [urlDraft, setUrlDraft] = useState(settings.backendServerUrl || "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [modelsReport, setModelsReport] = useState<ModelDiagnostic | null>(null);

  useEffect(() => {
    if (open) {
      setUrlDraft(settings.backendServerUrl || "");
      setFeedback(
        lastError
          ? { ok: false, text: lastError }
          : null
      );
    }
  }, [open, settings.backendServerUrl, lastError]);

  if (!open) return null;

  const isNative = isNativeAppContext();
  const activeUrl = getActiveBackendBaseUrl();

  const runActivationAndVerify = async (overrideUrl?: string) => {
    const raw = overrideUrl !== undefined ? overrideUrl : urlDraft;
    const trimmed = raw.trim();
    const normalized = normalizeBackendUrl(trimmed);

    if (trimmed && !normalized) {
      setFeedback({
        ok: false,
        text: "সঠিক সার্ভার লিংক দিন (যেমন: https://your-api.vercel.app বা https://your-app.run.app)।",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    onStatusChange("checking", null);

    try {
      if (overrideUrl === "") {
        setConfiguredBackendUrl("");
      }
      const targetUrl = normalized ? normalized : undefined;
      await checkBackendHealth(targetUrl);
      setConfiguredBackendUrl(normalized);
      setSettings((prev) => ({ ...prev, backendServerUrl: normalized }));
      setUrlDraft(normalized);

      let modelDiag: ModelDiagnostic | null = null;
      try {
        modelDiag = await checkAvailableModels(targetUrl);
        setModelsReport(modelDiag);
      } catch (probeErr) {
        const probeMsg = probeErr instanceof Error ? probeErr.message : "";
        if (probeMsg) {
          throw new Error(probeMsg);
        }
      }

      if (modelDiag && modelDiag.brainModel?.status === "error") {
        const detail = modelDiag.brainModel.detail || "";
        const isInvalidKey =
          detail.includes("401") ||
          detail.includes("UNAUTHENTICATED") ||
          detail.includes("API key not valid") ||
          detail.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED") ||
          detail.includes("API_KEY_INVALID");

        const humanError = isInvalidKey
          ? "সার্ভার অনলাইন আছে, কিন্তু ওই সার্ভারের GEMINI_API_KEY কাজ করছে না (401 Invalid Key)। Vercel > Settings > Environment Variables-এ কোটেশন (\") ছাড়া আসল Google AI Studio Key (AIza...) দিয়ে Redeploy করুন।"
          : `সার্ভার চালু আছে, তবে AI মডেল কাজ করছে না: ${detail}`;

        onStatusChange("offline", humanError);
        setFeedback({ ok: false, text: humanError });
        return;
      }

      onStatusChange("connected", null);
      setFeedback({
        ok: true,
        text: normalized
          ? `API Connection Active! (${normalized}) — চ্যাট ও ভয়েস এখন প্রস্তুত।`
          : "API Connection Active! বিল্ট-ইন সার্ভার সফলভাবে সক্রিয় হয়েছে।",
      });
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : "সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।";
      const isInvalidKey =
        rawMsg.includes("401") ||
        rawMsg.includes("UNAUTHENTICATED") ||
        rawMsg.includes("API key not valid") ||
        rawMsg.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED");
      const msg = isInvalidKey
        ? "সার্ভার অনলাইন আছে, কিন্তু সার্ভারের GEMINI_API_KEY সঠিক নয় (401 Invalid Key)। Vercel Environment Variables থেকে কোটেশন ছাড়া আসল Key দিয়ে Redeploy করুন।"
        : rawMsg;
      onStatusChange("offline", msg);
      setModelsReport(null);
      setFeedback({ ok: false, text: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="API Connection Control"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#04030c]/90 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#0e0a26] border border-purple-400/35 shadow-[0_20px_60px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-purple-400/15 flex items-center justify-between gap-3 bg-[#140f34]/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                apiStatus === "connected"
                  ? "bg-emerald-500/20 border border-emerald-400/45 text-emerald-300"
                  : apiStatus === "checking"
                  ? "bg-amber-500/20 border border-amber-400/45 text-amber-300"
                  : "bg-rose-500/20 border border-rose-400/45 text-rose-300"
              }`}
            >
              {apiStatus === "connected" ? (
                <PlugZap className="w-4 h-4" />
              ) : apiStatus === "checking" ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <WifiOff className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                API Connection Hub
              </h2>
              <p className="text-[11px] text-purple-200/75 truncate">
                সরাসরি সংযোগ চালু, পরীক্ষা ও Reconnect করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close API Connection Hub"
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
          {/* Active Connection Status Card */}
          <div
            className={`rounded-2xl p-3.5 border ${
              apiStatus === "connected"
                ? "bg-emerald-500/10 border-emerald-400/35"
                : apiStatus === "checking"
                ? "bg-amber-500/10 border-amber-400/35"
                : "bg-rose-500/10 border-rose-400/35"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    apiStatus === "connected"
                      ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                      : apiStatus === "checking"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-rose-400"
                  }`}
                />
                <span className="text-xs sm:text-sm font-bold text-white">
                  {apiStatus === "connected"
                    ? "API Connection Active"
                    : apiStatus === "checking"
                    ? "সংযোগ পরীক্ষা হচ্ছে..."
                    : "API Connection Disconnected"}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-white/[0.08] text-[10px] font-semibold text-purple-100">
                {activeUrl ? "Hosted Server" : isNative ? "APK Standalone" : "Built-in Cloud"}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-purple-100/80 break-all">
              {activeUrl
                ? `সক্রিয় সার্ভার: ${activeUrl}`
                : isNative
                ? "APK মোডে আপনার হোস্ট করা সার্ভার URL (Vercel / Node.js / Published App) বসিয়ে Activate করুন।"
                : "বিল্ট-ইন ক্লাউড সার্ভার সংযুক্ত আছে।"}
            </p>
          </div>

          {/* 1-Tap Test & Activate / Reconnect */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => runActivationAndVerify()}
              className="min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-[0_6px_18px_rgba(124,58,237,0.35)]"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
              <span>{busy ? "চালু হচ্ছে..." : "Test & Activate"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => runActivationAndVerify("")}
              className="min-h-[46px] px-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-purple-400/30 text-purple-100 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Server className="w-4 h-4 text-violet-300" />
              <span>{settings.backendServerUrl ? "Use Built-in Server" : "Check Built-in"}</span>
            </button>
          </div>

          {/* Direct Hosted Server URL Field */}
          <div className="rounded-2xl bg-[#070518] border border-purple-400/20 p-3.5 space-y-2.5">
            <label
              htmlFor="humu-quick-server-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-purple-100"
            >
              <Globe className="w-3.5 h-3.5 text-violet-300" />
              <span>Hosted Server URL (Vercel / Node.js / Published App)</span>
            </label>
            <input
              id="humu-quick-server-url"
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://your-humu-api.vercel.app"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#100c2c] border border-purple-400/30 text-xs sm:text-sm text-white placeholder:text-purple-200/40 focus:outline-none focus:border-violet-400"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => runActivationAndVerify(urlDraft)}
              className="w-full min-h-[42px] rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-400/40 text-emerald-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save URL &amp; Connect API</span>
            </button>
          </div>

          {/* Feedback Message */}
          {feedback && (
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                feedback.ok
                  ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-100"
                  : "bg-rose-500/12 border-rose-400/35 text-rose-100"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Live Model Diagnostics */}
          {modelsReport && (
            <div className="rounded-2xl bg-[#070518] border border-purple-400/20 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Cpu className="w-3.5 h-3.5 text-violet-300" />
                  Chat Brain
                </span>
                <span
                  className={
                    modelsReport.brainModel.status === "error"
                      ? "text-rose-300 font-semibold"
                      : "text-emerald-300 font-semibold"
                  }
                >
                  {modelsReport.brainModel.status === "ready" ? "Ready" : modelsReport.brainModel.status}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Volume2 className="w-3.5 h-3.5 text-sky-300" />
                  Natural Voice (TTS)
                </span>
                <span
                  className={
                    modelsReport.naturalTtsModel.status === "ready"
                      ? "text-emerald-300 font-semibold"
                      : "text-rose-300 font-semibold"
                  }
                >
                  {modelsReport.naturalTtsModel.status === "ready" ? "Ready" : "Offline"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <Activity className="w-3.5 h-3.5 text-teal-300" />
                  Live Call Channel
                </span>
                <span className="text-emerald-300 font-semibold">
                  {modelsReport.liveVoiceModel.id === "vercel-rest-voice" ? "REST Ready" : "Live Ready"}
                </span>
              </div>
              <p className="pt-1 text-[11px] text-purple-200/75 leading-relaxed">
                {modelsReport.liveVoiceModel.detail}
              </p>
            </div>
          )}

          {/* Quick Actions if launched from Voice Call failure */}
          {(onReconnectVoice || onSwitchToRestVoice) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {onReconnectVoice && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReconnectVoice();
                  }}
                  className="min-h-[42px] px-3 rounded-xl bg-violet-600/30 hover:bg-violet-600/45 border border-violet-400/45 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reconnect Live Call</span>
                </button>
              )}
              {onSwitchToRestVoice && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToRestVoice();
                  }}
                  className="min-h-[42px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-xs font-bold text-sky-100 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Switch to Voice Mode</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
