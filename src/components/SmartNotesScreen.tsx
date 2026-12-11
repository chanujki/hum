import { useState, type FormEvent } from "react";
import {
  Check,
  CheckSquare,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { sendChatMessage } from "../services/api";
import type { SmartNoteItem, UserSettings } from "../types/humu";

interface SmartNotesScreenProps {
  notes: SmartNoteItem[];
  setNotes: (val: SmartNoteItem[] | ((prev: SmartNoteItem[]) => SmartNoteItem[])) => void;
  settings: UserSettings;
  onSpeak: (text: string) => void;
}

export function SmartNotesScreen({
  notes,
  setNotes,
  settings,
  onSpeak,
}: SmartNotesScreenProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [aiPlan, setAiPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAddNote = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle && !cleanContent) return;

    const item: SmartNoteItem = {
      id: `${Date.now()}`,
      title: cleanTitle || cleanContent.slice(0, 42),
      content: cleanContent || cleanTitle,
      done: false,
      createdAt: new Date().toISOString(),
    };
    setNotes((prev) => [item, ...prev]);
    setTitle("");
    setContent("");
  };

  const toggleDone = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, done: !n.done } : n))
    );
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAiOrganize = async () => {
    const pending = notes.filter((n) => !n.done);
    if (pending.length === 0 || summarizing) return;
    setSummarizing(true);
    setError(null);
    try {
      const list = pending.map((n, i) => `${i + 1}. ${n.title}: ${n.content}`).join("\n");
      const res = await sendChatMessage({
        message: `আমার আজকের কাজ ও নোটগুলো দেখে একটি সুন্দর, বাস্তবসম্মত অগ্রাধিকার-ভিত্তিক সংক্ষিপ্ত পরিকল্পনা (Priority Plan) বানিয়ে বলো:\n${list}`,
        userName: settings.userName,
        personalMemory: settings.personalMemory,
        language: settings.language,
        personality: settings.personality,
        aiResponseDepth: "balanced",
        brainModel: settings.brainModel,
      });
      setAiPlan(res.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : "পরিকল্পনা তৈরি করা যায়নি।");
    } finally {
      setSummarizing(false);
    }
  };

  const pendingCount = notes.filter((n) => !n.done).length;

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-24 space-y-4">
      <div className="humu-neon-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white">
              Smart Notes &amp; Daily Tasks
            </h1>
            <p className="text-xs text-purple-200/75 mt-0.5">
              দরকারি নোট ও করণীয় কাজ সেভ রাখুন — হুমু এগুলো দিয়ে আজকের প্ল্যান সাজিয়ে দেবে
            </p>
          </div>

          {pendingCount > 0 && (
            <button
              type="button"
              disabled={summarizing}
              onClick={handleAiOrganize}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{summarizing ? "সাজানো হচ্ছে..." : "AI দিয়ে প্ল্যান সাজান"}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleAddNote} className="space-y-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="নোট বা কাজের শিরোনাম (যেমন: বিকেলে বাজার করা)..."
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070518] border border-purple-400/30 text-sm text-white placeholder:text-purple-300/50 focus:outline-none focus:border-violet-400"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="বিস্তারিত লিখুন (ঐচ্ছিক)..."
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#070518] border border-purple-400/30 text-sm text-white placeholder:text-purple-300/50 focus:outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              disabled={!title.trim() && !content.trim()}
              className="min-h-[44px] px-5 rounded-xl humu-orb-glow text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-4 h-4" />
              <span>নোট সেভ করুন</span>
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-2xl p-3 bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200">
          {error}
        </div>
      )}

      {aiPlan && (
        <div className="humu-neon-card-blue rounded-3xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-300">
              হুমাইরার সাজানো আজকের পরিকল্পনা
            </span>
            <button
              type="button"
              onClick={() => onSpeak(aiPlan)}
              className="min-h-[36px] px-3 rounded-xl bg-sky-500/20 border border-sky-400/35 text-xs text-sky-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>শুনুন</span>
            </button>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
            {aiPlan}
          </p>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 p-6 text-center text-sm text-purple-200/75">
          এখনো কোনো নোট বা কাজ যোগ করা হয়নি। ওপরে নতুন নোট লিখে সেভ করুন।
        </div>
      ) : (
        <div className="rounded-3xl bg-[#0d0924]/92 border border-purple-400/20 overflow-hidden divide-y divide-purple-400/12">
          {notes.map((note) => (
            <div
              key={note.id}
              className="min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => toggleDone(note.id)}
                className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className="mt-0.5 text-violet-300 shrink-0">
                  {note.done ? (
                    <CheckSquare className="w-5 h-5 text-emerald-300" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold leading-snug ${
                      note.done ? "line-through text-purple-300/50" : "text-white"
                    }`}
                  >
                    {note.title}
                  </p>
                  {note.content && note.content !== note.title && (
                    <p
                      className={`text-xs mt-0.5 leading-snug ${
                        note.done ? "line-through text-purple-300/40" : "text-purple-200/75"
                      }`}
                    >
                      {note.content}
                    </p>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSpeak(`${note.title}. ${note.content}`)}
                  aria-label="Read note aloud"
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteNote(note.id)}
                  aria-label="Delete note"
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  {note.done ? <Check className="w-4 h-4 text-emerald-300" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
