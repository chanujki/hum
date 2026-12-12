import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AlarmItem,
  LiveToolAction,
  LiveVoicePhase,
  UserSettings,
} from "../types/humu";
import {
  checkBackendHealth,
  getActiveBackendBaseUrl,
  isNativeAppContext,
  resolveLiveWsUrl,
} from "../services/api";
import { explainDeviceError } from "../utils/diagnostics";

interface UseLiveVoiceOptions {
  settings: UserSettings;
  weatherSummary?: string;
  alarms: AlarmItem[];
  onToolAction: (action: LiveToolAction) => void;
  onTurnComplete?: (userSaid: string, aiReplied: string) => void;
}

function downsampleBuffer(
  buffer: Float32Array,
  inputRate: number,
  outputRate: number
): Float32Array {
  if (inputRate === outputRate) return buffer;
  const ratio = inputRate / outputRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (
      let i = offsetBuffer;
      i < nextOffsetBuffer && i < buffer.length;
      i++
    ) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(
      i * 2,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return window.btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(bytes.length / 2);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function useLiveVoiceSession({
  settings,
  weatherSummary,
  alarms,
  onToolAction,
  onTurnComplete,
}: UseLiveVoiceOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [phase, setPhase] = useState<LiveVoicePhase>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<"permission" | "connection" | null>(null);
  const [userTranscript, setUserTranscript] = useState("");
  const [assistantTranscript, setAssistantTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activePlaybackNodesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const outputVolume = Math.max(0.1, Math.min(1, settings.voiceVolume ?? 0.9));
  useEffect(() => {
    if (outputGainRef.current && outputCtxRef.current && outputCtxRef.current.state !== "closed") {
      outputGainRef.current.gain.setValueAtTime(outputVolume, outputCtxRef.current.currentTime);
    }
  }, [outputVolume]);

  const isMutedRef = useRef(false);
  const phaseRef = useRef<LiveVoicePhase>("idle");
  const userTranscriptAccRef = useRef("");
  const aiTranscriptAccRef = useRef("");
  const onToolActionRef = useRef(onToolAction);
  const onTurnCompleteRef = useRef(onTurnComplete);

  useEffect(() => {
    onToolActionRef.current = onToolAction;
  }, [onToolAction]);

  useEffect(() => {
    onTurnCompleteRef.current = onTurnComplete;
  }, [onTurnComplete]);

  const setPhaseSafe = useCallback((next: LiveVoicePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearScheduledAudio = useCallback(() => {
    for (const node of activePlaybackNodesRef.current) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already stopped
      }
    }
    activePlaybackNodesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const schedulePcm24Chunk = useCallback(
    (base64Pcm: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx || ctx.state === "closed") return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => undefined);
      }

      const float32 = base64Pcm16ToFloat32(base64Pcm);
      if (float32.length === 0) return;

      // Compute RMS amplitude for orb glow animation
      let sum = 0;
      for (let i = 0; i < float32.length; i += 8) {
        sum += float32[i] * float32[i];
      }
      const rms = Math.sqrt(sum / Math.max(1, Math.ceil(float32.length / 8)));
      setAudioLevel(Math.min(1, rms * 3.8));

      const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
      audioBuffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      if (outputGainRef.current) {
        source.connect(outputGainRef.current);
      } else {
        source.connect(ctx.destination);
      }

      const startAt = Math.max(ctx.currentTime + 0.02, nextStartTimeRef.current);
      nextStartTimeRef.current = startAt + audioBuffer.duration;

      activePlaybackNodesRef.current.add(source);
      setPhaseSafe("speaking");

      source.onended = () => {
        activePlaybackNodesRef.current.delete(source);
        if (activePlaybackNodesRef.current.size === 0 && wsRef.current) {
          setAudioLevel(0.12);
          setPhaseSafe("listening");
        }
      };

      source.start(startAt);
    },
    [setPhaseSafe]
  );

  const cleanupHardwareAndWs = useCallback(() => {
    clearScheduledAudio();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current && inputCtxRef.current.state !== "closed") {
      inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }

    if (outputGainRef.current) {
      try {
        outputGainRef.current.disconnect();
      } catch {
        // Ignore
      }
      outputGainRef.current = null;
    }

    if (outputCtxRef.current && outputCtxRef.current.state !== "closed") {
      outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => undefined);
      wakeLockRef.current = null;
    }

    setAudioLevel(0);
  }, [clearScheduledAudio]);

  const stopLiveSession = useCallback(() => {
    cleanupHardwareAndWs();
    setIsOpen(false);
    setIsMinimized(false);
    setIsMuted(false);
    isMutedRef.current = false;
    setPhaseSafe("idle");
    setErrorMessage(null);
    setErrorKind(null);
  }, [cleanupHardwareAndWs, setPhaseSafe]);

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
  }, []);

  const interruptPlayback = useCallback(() => {
    clearScheduledAudio();
    if (phaseRef.current === "speaking") {
      setPhaseSafe("listening");
    }
  }, [clearScheduledAudio, setPhaseSafe]);

  const sendTextPromptToLive = useCallback((text: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && text.trim()) {
      setUserTranscript(text.trim());
      userTranscriptAccRef.current = text.trim();
      aiTranscriptAccRef.current = "";
      setAssistantTranscript("");
      setPhaseSafe("thinking");
      ws.send(JSON.stringify({ text: text.trim() }));
      return true;
    }
    return false;
  }, [setPhaseSafe]);

  const startLiveSession = useCallback(
    async (options?: { initialText?: string; startMinimized?: boolean }) => {
      cleanupHardwareAndWs();
      setIsOpen(true);
      setIsMinimized(Boolean(options?.startMinimized));
      setIsMuted(false);
      isMutedRef.current = false;
      setErrorMessage(null);
      setErrorKind(null);
      setUserTranscript(options?.initialText || "");
      setAssistantTranscript("");
      userTranscriptAccRef.current = options?.initialText || "";
      aiTranscriptAccRef.current = "";
      setPhaseSafe("connecting");

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;

        // Synchronous unlock inside user tap for Android WebView & iOS Safari
        let inputCtx: AudioContext;
        try {
          inputCtx = new AudioCtx({ sampleRate: 16000 });
        } catch {
          inputCtx = new AudioCtx();
        }
        let outputCtx: AudioContext;
        try {
          outputCtx = new AudioCtx({ sampleRate: 24000 });
        } catch {
          outputCtx = new AudioCtx();
        }
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;

        const gainNode = outputCtx.createGain();
        gainNode.gain.value = Math.max(0.1, Math.min(1, settings.voiceVolume ?? 0.9));
        gainNode.connect(outputCtx.destination);
        outputGainRef.current = gainNode;

        if (inputCtx.state === "suspended") await inputCtx.resume();
        if (outputCtx.state === "suspended") await outputCtx.resume();

        // Silent warm-up sound on outputCtx to guarantee instant playback
        const silent = outputCtx.createBuffer(1, 1, 24000);
        const sSrc = outputCtx.createBufferSource();
        sSrc.buffer = silent;
        sSrc.connect(gainNode);
        sSrc.start(0);

        if (!navigator.onLine) {
          throw new Error(
            "ইন্টারনেট সংযোগ বন্ধ আছে — তাই লাইভ ভয়েস কল চালু করা যাচ্ছে না।"
          );
        }

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "এই ব্রাউজার বা ওয়েবভিউয়ে মাইক্রোফোন অ্যাক্সেস সাপোর্ট নেই — তাই লাইভ কল চালু করা যাচ্ছে না।"
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
        mediaStreamRef.current = stream;

        // Keep Android phone screen awake during live hands-free voice conversation
        if (settings.keepScreenAwake !== false) {
          try {
            const navWithWakeLock = navigator as Navigator & {
              wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
            };
            if (navWithWakeLock.wakeLock) {
              wakeLockRef.current = await navWithWakeLock.wakeLock.request("screen");
            }
          } catch {
            // Wake Lock optional on unsupported browsers
          }
        }

        if (isNativeAppContext() && !getActiveBackendBaseUrl()) {
          setErrorKind("connection");
          setErrorMessage(
            "অ্যাপে কোনো API সার্ভার Active করা নেই। নিচের 'API Connection' বাটনে ট্যাপ করে সার্ভার চালু করুন অথবা 'Voice Mode' ব্যবহার করুন।"
          );
          setPhaseSafe("error");
          cleanupHardwareAndWs();
          return;
        }

        const ws = new WebSocket(resolveLiveWsUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "start",
              config: {
                userName: settings.userName,
                personalMemory: settings.personalMemory,
                language: settings.language,
                speechLang: settings.speechLang,
                voiceName: settings.humuVoiceId || "Sulafat",
                personality: settings.personality || "friendly",
                liveVoiceModel: settings.liveVoiceModel || "auto",
                brainModel: settings.brainModel || "auto",
                weatherSummary,
                ownerFacebookUrl: settings.ownerFacebookUrl,
                contacts: (settings.contacts || []).map((c) => ({
                  name: c.name,
                  phone: c.phone,
                })),
                alarms: alarms.map((a) => ({
                  time24: a.time24,
                  label: a.label,
                  enabled: a.enabled,
                })),
              },
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as {
              type?: string;
              audio?: string;
              text?: string;
              error?: string;
              name?: string;
              args?: Record<string, unknown>;
            };

            if (data.type === "ready") {
              setPhaseSafe("listening");

              // Begin real-time 16kHz PCM mic streaming
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(2048, 1, 1);
              sourceNodeRef.current = source;
              processorRef.current = processor;

              source.connect(processor);
              // Mute loopback to prevent echo feedback while keeping node active
              const zeroGain = inputCtx.createGain();
              zeroGain.gain.value = 0;
              processor.connect(zeroGain);
              zeroGain.connect(inputCtx.destination);

              processor.onaudioprocess = (e) => {
                if (
                  isMutedRef.current ||
                  !wsRef.current ||
                  wsRef.current.readyState !== WebSocket.OPEN
                ) {
                  return;
                }
                const raw = e.inputBuffer.getChannelData(0);

                // Calculate mic RMS level when not speaking
                if (phaseRef.current !== "speaking") {
                  let sum = 0;
                  for (let i = 0; i < raw.length; i += 8) {
                    sum += raw[i] * raw[i];
                  }
                  const rms = Math.sqrt(sum / Math.max(1, Math.ceil(raw.length / 8)));
                  setAudioLevel(Math.min(1, rms * 4.5));
                }

                const pcm16k = downsampleBuffer(raw, inputCtx.sampleRate, 16000);
                const base64 = floatTo16BitPcmBase64(pcm16k);
                wsRef.current.send(JSON.stringify({ audio: base64 }));
              };

              if (options?.initialText?.trim()) {
                ws.send(JSON.stringify({ text: options.initialText.trim() }));
                setPhaseSafe("thinking");
              }
            } else if (data.type === "input_transcript" && data.text) {
              userTranscriptAccRef.current =
                (userTranscriptAccRef.current ? userTranscriptAccRef.current + " " : "") +
                data.text;
              setUserTranscript(userTranscriptAccRef.current.trim());
              if (phaseRef.current === "listening") {
                setPhaseSafe("thinking");
              }
            } else if (data.type === "output_transcript" && data.text) {
              aiTranscriptAccRef.current += data.text;
              setAssistantTranscript(aiTranscriptAccRef.current.trim());
            } else if (data.type === "audio" && data.audio) {
              schedulePcm24Chunk(data.audio);
            } else if (data.type === "interrupted") {
              clearScheduledAudio();
              aiTranscriptAccRef.current = "";
              setPhaseSafe("listening");
            } else if (data.type === "turn_complete") {
              const u = userTranscriptAccRef.current.trim();
              const a = aiTranscriptAccRef.current.trim();
              if (u || a) {
                onTurnCompleteRef.current?.(u, a);
              }
              userTranscriptAccRef.current = "";
              aiTranscriptAccRef.current = "";
              if (activePlaybackNodesRef.current.size === 0) {
                setPhaseSafe("listening");
              }
            } else if (data.type === "tool_action" && data.name) {
              onToolActionRef.current({
                name: data.name,
                args: data.args || {},
              });
            } else if (data.type === "error") {
              setErrorKind("connection");
              setErrorMessage(data.error || "Live voice connection error.");
              setPhaseSafe("error");
            } else if (data.type === "closed") {
              if (phaseRef.current !== "idle") {
                setPhaseSafe("listening");
              }
            }
          } catch {
            // Ignore malformed socket message
          }
        };

        const diagnoseWsFailure = async () => {
          setErrorKind("connection");
          try {
            await checkBackendHealth();
            setErrorMessage(
              "API সার্ভার চালু আছে, তবে এই হোস্টে রিয়েল-টাইম Live Call (WebSocket) সাপোর্ট করছে না। সরাসরি 'Voice Mode' ব্যবহার করুন অথবা Node.js server.js চালান।"
            );
          } catch {
            setErrorMessage(
              "API সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না। নিচের 'API Connection' থেকে সার্ভার পরীক্ষা ও Reconnect করুন।"
            );
          }
          setPhaseSafe("error");
        };

        ws.onerror = () => {
          if (phaseRef.current === "connecting" || phaseRef.current === "listening") {
            diagnoseWsFailure();
          }
        };

        ws.onclose = () => {
          if (phaseRef.current === "connecting") {
            diagnoseWsFailure();
          }
        };
      } catch (err) {
        const msg = explainDeviceError("live", err);
        const isPerm =
          err instanceof Error &&
          (err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError" ||
            msg.includes("পারমিশন"));
        setErrorKind(isPerm ? "permission" : "connection");
        setErrorMessage(msg);
        setPhaseSafe("error");
        cleanupHardwareAndWs();
      }
    },
    [
      alarms,
      cleanupHardwareAndWs,
      clearScheduledAudio,
      schedulePcm24Chunk,
      setPhaseSafe,
      settings.brainModel,
      settings.contacts,
      settings.humuVoiceId,
      settings.keepScreenAwake,
      settings.language,
      settings.liveVoiceModel,
      settings.ownerFacebookUrl,
      settings.personalMemory,
      settings.personality,
      settings.speechLang,
      settings.userName,
      settings.voiceVolume,
      weatherSummary,
    ]
  );

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (outputCtxRef.current?.state === "suspended") {
          outputCtxRef.current.resume().catch(() => undefined);
        }
        if (inputCtxRef.current?.state === "suspended") {
          inputCtxRef.current.resume().catch(() => undefined);
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cleanupHardwareAndWs();
    };
  }, [cleanupHardwareAndWs]);

  return {
    isOpen,
    isMinimized,
    setIsMinimized,
    phase,
    isMuted,
    errorMessage,
    errorKind,
    userTranscript,
    assistantTranscript,
    audioLevel,
    startLiveSession,
    stopLiveSession,
    toggleMute,
    interruptPlayback,
    sendTextPromptToLive,
  };
}
