import http from "http";
import { WebSocketServer } from "ws";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import app, {
  CREATOR_IDENTITY_INSTRUCTION,
  HUMAN_FEMALE_DELIVERY_RULE,
  extractGeminiError,
  getAiClient,
  getPersonalityRule,
  resolveFemaleVoice,
} from "./api/index.js";

const PORT = Number(process.env.PORT) || 3000;
const LIVE_MODEL =
  process.env.GEMINI_LIVE_MODEL || "gemini-2.5-flash-native-audio-preview-09-2025";

let liveAiSingleton = null;

function getLiveAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Environment Variables.");
  }
  if (!liveAiSingleton) {
    liveAiSingleton = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
    });
  }
  return liveAiSingleton;
}

const LIVE_ASSISTANT_TOOLS = [
  {
    name: "phone_call",
    description: "Initiates a phone call dialer draft for a contact name or phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING, description: "Recipient name" },
        phoneNumber: { type: Type.STRING, description: "Phone number if known" },
      },
    },
  },
  {
    name: "send_sms",
    description: "Composes and opens an SMS draft to a recipient with a message body.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING, description: "Recipient name" },
        phoneNumber: { type: Type.STRING, description: "Phone number if known" },
        smsBody: { type: Type.STRING, description: "Written SMS text message" },
      },
      required: ["smsBody"],
    },
  },
  {
    name: "open_app_or_url",
    description:
      "Opens a supported app or web destination such as YouTube, Facebook, Google, Maps, Gmail, WhatsApp, Spotify, Camera, Chat, Settings, Translator, or AI Forge.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: {
          type: Type.STRING,
          description:
            "One of: youtube, facebook, google, maps, gmail, calendar, whatsapp, spotify, calculator, camera, settings, translator, forge, search, chat, phone_control, home, notes",
        },
        query: { type: Type.STRING, description: "Optional search query" },
      },
      required: ["appName"],
    },
  },
  {
    name: "manage_alarm_or_timer",
    description: "Sets or cancels a clock alarm (HH:MM 24h format) or countdown timer in seconds.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: "One of: set_alarm, cancel_alarm, set_timer, cancel_timer",
        },
        time24: { type: Type.STRING, description: "24-hour HH:MM" },
        label: { type: Type.STRING, description: "Short alarm label" },
        seconds: { type: Type.NUMBER, description: "Timer duration in seconds" },
      },
      required: ["operation"],
    },
  },
  {
    name: "navigate_screen",
    description: "Navigates inside HUMU AI.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        screen: {
          type: Type.STRING,
          description:
            "home, chat, camera, jarvis, settings, history, forge, translator, search, phone_control, notes, minimize_voice, end_voice",
        },
      },
      required: ["screen"],
    },
  },
  {
    name: "internet_search",
    description: "Searches live Google Search for current news, scores, prices, or facts.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "Search query" },
      },
      required: ["query"],
    },
  },
];

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const pathname = (req.url || "").split("?")[0];
  if (pathname === "/api/live") {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  } else {
    socket.destroy();
  }
});

wss.on("connection", (clientWs) => {
  let liveSession = null;
  let isClosing = false;

  const safeSend = (payload) => {
    if (clientWs.readyState === 1) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  clientWs.on("message", async (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === "start") {
        if (liveSession) return;
        const liveAi = getLiveAiClient();
        const cfg = msg.config || {};
        const selectedLiveVoice = resolveFemaleVoice(cfg.voiceName);
        const contactList = [
          "রাকিব মাহমুদ (মালিক/রিকু/Owner): 01771306867",
          ...(Array.isArray(cfg.contacts) ? cfg.contacts.map((c) => `${c.name}: ${c.phone}`) : []),
        ].join(", ");
        const alarmList =
          Array.isArray(cfg.alarms) && cfg.alarms.length > 0
            ? cfg.alarms
                .map((a) => `${a.time24} (${a.enabled ? "on" : "off"} ${a.label || ""})`)
                .join(", ")
            : "none";

        const langRule =
          cfg.language === "en" || cfg.speechLang === "en-US"
            ? "Speak primarily in warm, natural conversational English like a real friendly young woman on a call, or switch smoothly to colloquial Bengali if spoken to in Bengali."
            : "Speak primarily in warm, soft everyday spoken Bengali (মুখের সাবলীল কথ্য বাংলা) or fluent English when spoken to in English.";

        const systemInstruction = `You are Humaira (nicknamed Humu), a real-time, warm female companion for ${
          cfg.userName || "Boss"
        }.
${CREATOR_IDENTITY_INSTRUCTION}
${getPersonalityRule(cfg.personality)}
${cfg.personalMemory?.trim() ? `Saved user memory/routine: ${cfg.personalMemory.trim()}.` : ""}
${HUMAN_FEMALE_DELIVERY_RULE}
${langRule}
Current Weather: ${cfg.weatherSummary || "unavailable"}.
Owner Facebook Profile: ${cfg.ownerFacebookUrl?.trim() || "not saved yet (search Rakib Mahmud)"}.
Saved Contacts: ${contactList}.
Current Alarms: ${alarmList}.`;

        liveSession = await liveAi.live.connect({
          model: LIVE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedLiveVoice },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: LIVE_ASSISTANT_TOOLS }],
            systemInstruction,
          },
          callbacks: {
            onmessage: async (message) => {
              if (isClosing) return;
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend({ type: "input_transcript", text: content.inputTranscription.text });
              }
              if (content?.outputTranscription?.text) {
                safeSend({ type: "output_transcript", text: content.outputTranscription.text });
              }

              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({ type: "audio", audio: part.inlineData.data });
                }
              }

              if (content?.interrupted) safeSend({ type: "interrupted" });
              if (content?.turnComplete) safeSend({ type: "turn_complete" });

              const calls = message.toolCall?.functionCalls ?? [];
              if (calls.length > 0 && liveSession) {
                const responses = [];
                for (const call of calls) {
                  const args = call.args || {};
                  if (call.name === "internet_search") {
                    const query = String(args.query || "").trim();
                    try {
                      const ai = getAiClient();
                      const searchRes = await ai.models.generateContent({
                        model: "gemini-2.5-flash",
                        contents: query || "latest news",
                        config: {
                          tools: [{ googleSearch: {} }],
                          systemInstruction:
                            "Return a concise 2-sentence factual summary from search results.",
                        },
                      });
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: { result: searchRes.text || "No results found." },
                      });
                    } catch (searchErr) {
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: {
                          error: searchErr instanceof Error ? searchErr.message : "Search failed",
                        },
                      });
                    }
                  } else {
                    safeSend({ type: "tool_action", name: call.name, args });
                    responses.push({
                      id: call.id,
                      name: call.name,
                      response: { ok: true, executed: call.name, args },
                    });
                  }
                }
                try {
                  liveSession.sendToolResponse({ functionResponses: responses });
                } catch {
                  // Ignore if session already closed
                }
              }
            },
            onerror: (err) => {
              safeSend({
                type: "error",
                error: err instanceof Error ? err.message : "Live voice stream error.",
              });
            },
            onclose: () => {
              if (!isClosing) safeSend({ type: "closed" });
            },
          },
        });

        safeSend({ type: "ready" });
        return;
      }

      if (!liveSession) return;

      if (msg.audio) {
        liveSession.sendRealtimeInput({
          audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
        });
      } else if (msg.video) {
        liveSession.sendRealtimeInput({
          video: { data: msg.video, mimeType: "image/jpeg" },
        });
      } else if (msg.text) {
        liveSession.sendRealtimeInput({ text: msg.text });
      }
    } catch (err) {
      const { message } = extractGeminiError(err);
      safeSend({ type: "error", error: message });
    }
  });

  clientWs.on("close", () => {
    isClosing = true;
    if (liveSession) {
      try {
        liveSession.close();
      } catch {
        // Ignore close error
      }
      liveSession = null;
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`HUMU AI Node.js API server running on http://0.0.0.0:${PORT}`);
});
