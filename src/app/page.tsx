"use client";

import { useEffect, useMemo, useState } from "react";

type Status = "INBOX" | "DRAFTING" | "REVIEW" | "POSTED";

type Item = {
  id: string;
  url: string;
  comment: string;
  status: Status;
  drafts: { id: string; text: string }[];
};

type Personality = {
  id: string;
  name: string;
  tonePreset: string;
  toneRules: string;
  styleNotes: string;
  structureTemplate: string;
  isDefault: boolean;
};

const COLUMNS: { key: Status; label: string }[] = [
  { key: "INBOX", label: "Inbox" },
  { key: "DRAFTING", label: "Drafting" },
  { key: "REVIEW", label: "Review" },
  { key: "POSTED", label: "Posted" },
];

const TONE_OPTIONS = [
  { value: "AUTHENTIC_AUTHORITY", label: "Authentic Authority" },
  { value: "TEACHER_OPERATOR", label: "Teacher-Operator" },
  { value: "FOUNDER_STRAIGHT_TALK", label: "Founder Straight Talk" },
];

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [url, setUrl] = useState("");
  const [comment, setComment] = useState("");
  const [personalityId, setPersonalityId] = useState("");
  const [loading, setLoading] = useState(false);

  const [activePersonalityId, setActivePersonalityId] = useState("");
  const [pName, setPName] = useState("");
  const [pTonePreset, setPTonePreset] = useState("AUTHENTIC_AUTHORITY");
  const [pToneRules, setPToneRules] = useState("");
  const [pStyleNotes, setPStyleNotes] = useState("");
  const [pStructureTemplate, setPStructureTemplate] = useState("");

  const byStatus = useMemo(() => {
    return COLUMNS.reduce((acc, col) => {
      acc[col.key] = items.filter((i) => i.status === col.key);
      return acc;
    }, {} as Record<Status, Item[]>);
  }, [items]);

  async function load() {
    const [itemsRes, personalitiesRes] = await Promise.all([
      fetch("/api/items", { cache: "no-store" }),
      fetch("/api/personalities", { cache: "no-store" }),
    ]);

    const itemsData = await itemsRes.json();
    const personalitiesData = await personalitiesRes.json();

    const fetchedPersonalities: Personality[] = personalitiesData.personalities ?? [];
    setItems(itemsData.items ?? []);
    setPersonalities(fetchedPersonalities);

    const preferred =
      fetchedPersonalities.find((p) => p.id === personalityId) ??
      fetchedPersonalities.find((p) => p.isDefault) ??
      fetchedPersonalities[0];

    if (preferred) {
      setPersonalityId(preferred.id);
      setActivePersonalityId(preferred.id);
      setPName(preferred.name);
      setPTonePreset(preferred.tonePreset || "AUTHENTIC_AUTHORITY");
      setPToneRules(preferred.toneRules || "");
      setPStyleNotes(preferred.styleNotes || "");
      setPStructureTemplate(preferred.structureTemplate || "");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, comment, personalityId: personalityId || undefined }),
      });
      setUrl("");
      setComment("");
      await load();
    } finally {
      setLoading(false);
    }
  }

  async function moveItem(id: string, status: Status) {
    await fetch(`/api/items/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function generateDraft(id: string) {
    await fetch(`/api/items/${id}/generate`, { method: "POST" });
    await load();
  }

  async function savePersonality() {
    if (!activePersonalityId) return;

    await fetch(`/api/personalities/${activePersonalityId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pName,
        tonePreset: pTonePreset,
        toneRules: pToneRules,
        styleNotes: pStyleNotes,
        structureTemplate: pStructureTemplate,
      }),
    });

    await load();
  }

  async function createPersonality() {
    const res = await fetch("/api/personalities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `LinkedIn Persona ${personalities.length + 1}`,
        tonePreset: "AUTHENTIC_AUTHORITY",
        toneRules: pToneRules,
        styleNotes: pStyleNotes,
        structureTemplate: pStructureTemplate,
      }),
    });

    const data = await res.json();
    if (data.personality?.id) {
      setActivePersonalityId(data.personality.id);
      setPersonalityId(data.personality.id);
    }

    await load();
  }

  function switchActivePersonality(nextId: string) {
    const p = personalities.find((x) => x.id === nextId);
    if (!p) return;
    setActivePersonalityId(nextId);
    setPName(p.name);
    setPTonePreset(p.tonePreset || "AUTHENTIC_AUTHORITY");
    setPToneRules(p.toneRules || "");
    setPStyleNotes(p.styleNotes || "");
    setPStructureTemplate(p.structureTemplate || "");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <h1 className="text-2xl font-bold">LinkedIn Content Queue</h1>

        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Personality Editor</h2>
            <select
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={activePersonalityId}
              onChange={(e) => switchActivePersonality(e.target.value)}
            >
              {personalities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isDefault ? "(default)" : ""}
                </option>
              ))}
            </select>
            <button
              onClick={createPersonality}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              + New persona
            </button>
            <button
              onClick={savePersonality}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
            >
              Save persona
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <input
              className="rounded-lg border border-slate-300 px-3 py-2"
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Persona name"
            />
            <select
              className="rounded-lg border border-slate-300 px-3 py-2"
              value={pTonePreset}
              onChange={(e) => setPTonePreset(e.target.value)}
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <textarea
              className="min-h-28 rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              value={pToneRules}
              onChange={(e) => setPToneRules(e.target.value)}
              placeholder="Tone rules"
            />
            <textarea
              className="min-h-20 rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              value={pStyleNotes}
              onChange={(e) => setPStyleNotes(e.target.value)}
              placeholder="Style notes (ex: conversational, one sentence paragraphs)"
            />
            <textarea
              className="min-h-48 rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              value={pStructureTemplate}
              onChange={(e) => setPStructureTemplate(e.target.value)}
              placeholder="LinkedIn structure template"
            />
          </div>
        </section>

        <form
          onSubmit={createItem}
          className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-12"
        >
          <input
            className="md:col-span-4 rounded-lg border border-slate-300 px-3 py-2"
            placeholder="https://link-to-content"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <input
            className="md:col-span-5 rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Your comment / angle"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <select
            className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2"
            value={personalityId}
            onChange={(e) => setPersonalityId(e.target.value)}
          >
            {personalities.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            disabled={loading}
            className="md:col-span-1 rounded-lg bg-slate-900 px-3 py-2 text-white disabled:opacity-60"
          >
            Add
          </button>
        </form>

        <div className="grid gap-4 md:grid-cols-4">
          {COLUMNS.map((col) => (
            <section key={col.key} className="rounded-xl border border-slate-200 bg-white p-3">
              <h2 className="mb-3 font-semibold">{col.label}</h2>
              <div className="space-y-3">
                {byStatus[col.key]?.map((item) => (
                  <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <a href={item.url} target="_blank" className="line-clamp-1 text-blue-700" rel="noreferrer">
                      {item.url}
                    </a>
                    <p className="mt-1 line-clamp-3">{item.comment}</p>

                    {item.drafts[0] && (
                      <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap rounded bg-slate-100 p-2 text-xs">
                        {item.drafts[0].text}
                      </pre>
                    )}

                    <div className="mt-2 flex flex-wrap gap-2">
                      {col.key !== "REVIEW" && col.key !== "POSTED" && (
                        <button
                          onClick={() => generateDraft(item.id)}
                          className="rounded bg-indigo-600 px-2 py-1 text-xs text-white"
                        >
                          Generate
                        </button>
                      )}
                      {COLUMNS.filter((c) => c.key !== col.key).map((target) => (
                        <button
                          key={target.key}
                          onClick={() => moveItem(item.id, target.key)}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          → {target.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {!byStatus[col.key]?.length && (
                  <p className="text-xs text-slate-400">No items</p>
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
