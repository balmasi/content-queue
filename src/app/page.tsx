"use client";

import { useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";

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
  isDefault: boolean;
};

type PostTemplate = {
  id: string;
  name: string;
  prompt: string;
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
  const [postTemplates, setPostTemplates] = useState<PostTemplate[]>([]);

  const [url, setUrl] = useState("");
  const [comment, setComment] = useState("");
  const [personalityId, setPersonalityId] = useState("");
  const [postTemplateId, setPostTemplateId] = useState("");
  const [loadingAdd, setLoadingAdd] = useState(false);

  const [showPersonaModal, setShowPersonaModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const [editingPersonaId, setEditingPersonaId] = useState("");
  const [pName, setPName] = useState("");
  const [pTonePreset, setPTonePreset] = useState("AUTHENTIC_AUTHORITY");
  const [pToneRules, setPToneRules] = useState("");
  const [pStyleNotes, setPStyleNotes] = useState("");

  const [editingTemplateId, setEditingTemplateId] = useState("");
  const [tName, setTName] = useState("");
  const [tPrompt, setTPrompt] = useState("");

  const byStatus = useMemo(() => {
    return COLUMNS.reduce((acc, col) => {
      acc[col.key] = items.filter((i) => i.status === col.key);
      return acc;
    }, {} as Record<Status, Item[]>);
  }, [items]);

  async function readJsonSafe(res: Response) {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  }

  async function load() {
    const [itemsRes, personalitiesRes, templatesRes] = await Promise.all([
      fetch("/api/items", { cache: "no-store" }),
      fetch("/api/personalities", { cache: "no-store" }),
      fetch("/api/post-templates", { cache: "no-store" }),
    ]);

    const [itemsData, pData, tData] = await Promise.all([
      readJsonSafe(itemsRes),
      readJsonSafe(personalitiesRes),
      readJsonSafe(templatesRes),
    ]);

    if (!itemsRes.ok || !personalitiesRes.ok || !templatesRes.ok) {
      toast.error("Could not load all data. Check API health.");
    }

    const pList: Personality[] = pData.personalities ?? [];
    const tList: PostTemplate[] = tData.postTemplates ?? [];

    setItems(itemsData.items ?? []);
    setPersonalities(pList);
    setPostTemplates(tList);

    const defaultP = pList.find((x) => x.isDefault) ?? pList[0];
    const defaultT = tList.find((x) => x.isDefault) ?? tList[0];

    if (!personalityId && defaultP) setPersonalityId(defaultP.id);
    if (!postTemplateId && defaultT) setPostTemplateId(defaultT.id);

    if (!editingPersonaId && defaultP) loadPersonaForm(defaultP.id, pList);
    if (!editingTemplateId && defaultT) loadTemplateForm(defaultT.id, tList);
  }

  function loadPersonaForm(id: string, source = personalities) {
    const p = source.find((x) => x.id === id);
    if (!p) return;
    setEditingPersonaId(id);
    setPName(p.name);
    setPTonePreset(p.tonePreset);
    setPToneRules(p.toneRules);
    setPStyleNotes(p.styleNotes);
  }

  function loadTemplateForm(id: string, source = postTemplates) {
    const t = source.find((x) => x.id === id);
    if (!t) return;
    setEditingTemplateId(id);
    setTName(t.name);
    setTPrompt(t.prompt);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    setLoadingAdd(true);
    const req = fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, comment, personalityId, postTemplateId }),
    });

    toast.promise(req, {
      loading: "Adding to queue...",
      success: async () => {
        setUrl("");
        setComment("");
        await load();
        return "Added to Inbox";
      },
      error: "Failed to add item",
    });

    await req.finally(() => setLoadingAdd(false));
  }

  async function moveItem(id: string, status: Status) {
    const req = fetch(`/api/items/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    toast.promise(req, {
      loading: "Moving card...",
      success: async () => {
        await load();
        return `Moved to ${status.toLowerCase()}`;
      },
      error: "Move failed",
    });
  }

  async function generateDraft(id: string) {
    const req = fetch(`/api/items/${id}/generate`, { method: "POST" });
    toast.promise(req, {
      loading: "Generating draft...",
      success: async () => {
        await load();
        return "Draft generated";
      },
      error: "Draft generation failed",
    });
  }

  async function savePersona() {
    const req = fetch(`/api/personalities/${editingPersonaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pName,
        tonePreset: pTonePreset,
        toneRules: pToneRules,
        styleNotes: pStyleNotes,
      }),
    });

    toast.promise(req, {
      loading: "Saving persona...",
      success: async () => {
        await load();
        return "Persona saved";
      },
      error: "Failed to save persona",
    });
  }

  async function createPersona() {
    const req = await fetch("/api/personalities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `Persona ${personalities.length + 1}`,
        tonePreset: "AUTHENTIC_AUTHORITY",
        toneRules: pToneRules,
        styleNotes: pStyleNotes,
      }),
    });
    if (!req.ok) return toast.error("Could not create persona");
    const data = await req.json();
    await load();
    loadPersonaForm(data.personality.id, [...personalities, data.personality]);
    toast.success("Persona created");
  }

  async function deletePersona(id: string) {
    const req = await fetch(`/api/personalities/${id}`, { method: "DELETE" });
    if (!req.ok) {
      const data = await req.json().catch(() => ({}));
      return toast.error(data.error ?? "Could not delete persona");
    }
    await load();
    toast.success("Persona deleted");
  }

  async function saveTemplate() {
    const req = fetch(`/api/post-templates/${editingTemplateId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: tName, prompt: tPrompt }),
    });

    toast.promise(req, {
      loading: "Saving template...",
      success: async () => {
        await load();
        return "Template saved";
      },
      error: "Failed to save template",
    });
  }

  async function createTemplate() {
    const req = await fetch("/api/post-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `Template ${postTemplates.length + 1}`, prompt: tPrompt }),
    });
    if (!req.ok) return toast.error("Could not create template");
    const data = await req.json();
    await load();
    loadTemplateForm(data.postTemplate.id, [...postTemplates, data.postTemplate]);
    toast.success("Template created");
  }

  async function deleteTemplate(id: string) {
    const req = await fetch(`/api/post-templates/${id}`, { method: "DELETE" });
    if (!req.ok) {
      const data = await req.json().catch(() => ({}));
      return toast.error(data.error ?? "Could not delete template");
    }
    await load();
    toast.success("Template deleted");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <Toaster richColors position="top-right" />
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="text-2xl font-bold">LinkedIn Content Queue</h1>
          <p className="mt-1 text-sm text-slate-600">Persona controls voice. Post Template controls structure.</p>
        </header>

        <form onSubmit={createItem} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
          <input className="md:col-span-3 rounded-lg border border-slate-300 px-3 py-2 focus:border-slate-500 focus:outline-none" placeholder="https://link-to-content" value={url} onChange={(e) => setUrl(e.target.value)} required />
          <input className="md:col-span-3 rounded-lg border border-slate-300 px-3 py-2 focus:border-slate-500 focus:outline-none" placeholder="Your angle / notes" value={comment} onChange={(e) => setComment(e.target.value)} required />

          <div className="md:col-span-2 flex gap-2">
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={personalityId} onChange={(e) => setPersonalityId(e.target.value)}>
              {personalities.map((p) => (<option key={p.id} value={p.id}>{p.name}{p.isDefault ? " (default)" : ""}</option>))}
            </select>
            <button type="button" onClick={() => setShowPersonaModal(true)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium transition hover:bg-slate-100">Manage</button>
          </div>

          <div className="md:col-span-3 flex gap-2">
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={postTemplateId} onChange={(e) => setPostTemplateId(e.target.value)}>
              {postTemplates.map((t) => (<option key={t.id} value={t.id}>{t.name}{t.isDefault ? " (default)" : ""}</option>))}
            </select>
            <button type="button" onClick={() => setShowTemplateModal(true)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium transition hover:bg-slate-100">Manage</button>
          </div>

          <button disabled={loadingAdd} className="md:col-span-1 rounded-lg bg-slate-900 px-3 py-2 text-white transition hover:bg-slate-700 disabled:opacity-60">{loadingAdd ? "..." : "Add"}</button>
        </form>

        <div className="grid gap-4 md:grid-cols-4">
          {COLUMNS.map((col) => (
            <section key={col.key} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <h2 className="mb-3 font-semibold">{col.label}</h2>
              <div className="space-y-3">
                {byStatus[col.key]?.map((item) => (
                  <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <a href={item.url} target="_blank" className="line-clamp-1 text-blue-700 hover:underline" rel="noreferrer">{item.url}</a>
                    <p className="mt-1 line-clamp-3">{item.comment}</p>
                    {item.drafts[0] && <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap rounded bg-slate-100 p-2 text-xs">{item.drafts[0].text}</pre>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {col.key !== "REVIEW" && col.key !== "POSTED" && (
                        <button onClick={() => generateDraft(item.id)} className="rounded bg-indigo-600 px-2 py-1 text-xs text-white transition hover:bg-indigo-500">Generate</button>
                      )}
                      {COLUMNS.filter((c) => c.key !== col.key).map((target) => (
                        <button key={target.key} onClick={() => moveItem(item.id, target.key)} className="rounded border border-slate-300 px-2 py-1 text-xs transition hover:bg-slate-100">→ {target.label}</button>
                      ))}
                    </div>
                  </div>
                ))}
                {!byStatus[col.key]?.length && <p className="text-xs text-slate-400">No items</p>}
              </div>
            </section>
          ))}
        </div>
      </div>

      {showPersonaModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-4xl rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Manage Personas</h3><button onClick={() => setShowPersonaModal(false)} className="rounded border px-2 py-1 text-sm hover:bg-slate-100">Close</button></div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2">
                {personalities.map((p) => (
                  <div key={p.id} className={`rounded border p-2 ${editingPersonaId === p.id ? "border-slate-800" : "border-slate-200"}`}>
                    <button onClick={() => loadPersonaForm(p.id)} className="w-full text-left text-sm font-medium hover:underline">{p.name} {p.isDefault ? "(default)" : ""}</button>
                    {!p.isDefault && <button onClick={() => deletePersona(p.id)} className="mt-1 text-xs text-red-600 hover:underline">Delete</button>}
                  </div>
                ))}
                <button onClick={createPersona} className="w-full rounded border px-2 py-2 text-sm hover:bg-slate-100">+ New persona</button>
              </div>
              <div className="space-y-2 md:col-span-2">
                <input className="w-full rounded border px-3 py-2" value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Persona name" />
                <select className="w-full rounded border px-3 py-2" value={pTonePreset} onChange={(e) => setPTonePreset(e.target.value)}>{TONE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
                <textarea className="min-h-28 w-full rounded border px-3 py-2" value={pToneRules} onChange={(e) => setPToneRules(e.target.value)} placeholder="Language, tone, personality rules" />
                <textarea className="min-h-20 w-full rounded border px-3 py-2" value={pStyleNotes} onChange={(e) => setPStyleNotes(e.target.value)} placeholder="Style notes" />
                <button onClick={savePersona} className="rounded bg-slate-900 px-3 py-2 text-white hover:bg-slate-700">Save persona</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTemplateModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-4xl rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Manage Post Templates</h3><button onClick={() => setShowTemplateModal(false)} className="rounded border px-2 py-1 text-sm hover:bg-slate-100">Close</button></div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2">
                {postTemplates.map((t) => (
                  <div key={t.id} className={`rounded border p-2 ${editingTemplateId === t.id ? "border-slate-800" : "border-slate-200"}`}>
                    <button onClick={() => loadTemplateForm(t.id)} className="w-full text-left text-sm font-medium hover:underline">{t.name} {t.isDefault ? "(default)" : ""}</button>
                    {!t.isDefault && <button onClick={() => deleteTemplate(t.id)} className="mt-1 text-xs text-red-600 hover:underline">Delete</button>}
                  </div>
                ))}
                <button onClick={createTemplate} className="w-full rounded border px-2 py-2 text-sm hover:bg-slate-100">+ New template</button>
              </div>
              <div className="space-y-2 md:col-span-2">
                <input className="w-full rounded border px-3 py-2" value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Template name" />
                <textarea className="min-h-72 w-full rounded border px-3 py-2" value={tPrompt} onChange={(e) => setTPrompt(e.target.value)} placeholder="Prompt template controlling structure / hook / CTA" />
                <button onClick={saveTemplate} className="rounded bg-slate-900 px-3 py-2 text-white hover:bg-slate-700">Save template</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
