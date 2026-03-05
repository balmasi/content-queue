"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast, Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Pencil, Plus, Trash2, User, Save } from "lucide-react";

type Personality = {
  id: string;
  name: string;
  tonePreset: string;
  toneRules: string;
  styleNotes: string;
  isDefault: boolean;
};

type PostTemplate = { id: string; name: string; prompt: string; isDefault: boolean };

const TONE_OPTIONS = [
  { value: "AUTHENTIC_AUTHORITY", label: "Authentic Authority" },
  { value: "TEACHER_OPERATOR", label: "Teacher-Operator" },
  { value: "FOUNDER_STRAIGHT_TALK", label: "Founder Straight Talk" },
];

export default function SettingsPage() {
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [templates, setTemplates] = useState<PostTemplate[]>([]);

  const [personaModalOpen, setPersonaModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [personaEditingId, setPersonaEditingId] = useState<string | null>(null);
  const [templateEditingId, setTemplateEditingId] = useState<string | null>(null);

  const [pName, setPName] = useState("");
  const [pTonePreset, setPTonePreset] = useState("AUTHENTIC_AUTHORITY");
  const [pToneRules, setPToneRules] = useState("");
  const [pStyleNotes, setPStyleNotes] = useState("");

  const [tName, setTName] = useState("");
  const [tPrompt, setTPrompt] = useState("");

  async function readJsonSafe(res: Response) {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  }

  function formatApiError(data: unknown, fallback: string) {
    if (!data || typeof data !== "object") return fallback;
    const payload = data as Record<string, unknown>;

    if (typeof payload.error === "string") return payload.error;

    const fieldErrors = payload.fieldErrors as Record<string, string[]> | undefined;
    if (fieldErrors) {
      const firstField = Object.values(fieldErrors).find((arr) => Array.isArray(arr) && arr.length)?.[0];
      if (firstField) return firstField;
    }

    const formErrors = payload.formErrors as string[] | undefined;
    if (Array.isArray(formErrors) && formErrors.length) return formErrors[0];

    return fallback;
  }

  const load = useCallback(async () => {
    const [pRes, tRes] = await Promise.all([
      fetch("/api/personalities", { cache: "no-store" }),
      fetch("/api/post-templates", { cache: "no-store" }),
    ]);

    const [pData, tData] = await Promise.all([readJsonSafe(pRes), readJsonSafe(tRes)]);
    setPersonalities(pData.personalities ?? []);
    setTemplates(tData.postTemplates ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function openPersonaCreate() {
    setPersonaEditingId(null);
    setPName("");
    setPTonePreset("AUTHENTIC_AUTHORITY");
    setPToneRules("Write in first person. Be direct, conversational, and practical.");
    setPStyleNotes("Short paragraphs, no fluff, concrete takeaway.");
    setPersonaModalOpen(true);
  }

  function openPersonaEdit(p: Personality) {
    setPersonaEditingId(p.id);
    setPName(p.name);
    setPTonePreset(p.tonePreset);
    setPToneRules(p.toneRules);
    setPStyleNotes(p.styleNotes);
    setPersonaModalOpen(true);
  }

  function openTemplateCreate() {
    setTemplateEditingId(null);
    setTName("");
    setTPrompt("");
    setTemplateModalOpen(true);
  }

  function openTemplateEdit(t: PostTemplate) {
    setTemplateEditingId(t.id);
    setTName(t.name);
    setTPrompt(t.prompt);
    setTemplateModalOpen(true);
  }

  async function savePersona() {
    const fallback = personaEditingId ? "Could not save persona" : "Could not create persona";
    const res = await fetch(personaEditingId ? `/api/personalities/${personaEditingId}` : "/api/personalities", {
      method: personaEditingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: pName, tonePreset: pTonePreset, toneRules: pToneRules, styleNotes: pStyleNotes }),
    });

    const data = await readJsonSafe(res);
    if (!res.ok) return toast.error(formatApiError(data, fallback));

    setPersonaModalOpen(false);
    await load();
    toast.success(personaEditingId ? "Persona updated" : "Persona created");
  }

  async function saveTemplate() {
    const fallback = templateEditingId ? "Could not save template" : "Could not create template";
    const res = await fetch(templateEditingId ? `/api/post-templates/${templateEditingId}` : "/api/post-templates", {
      method: templateEditingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: tName, prompt: tPrompt }),
    });

    const data = await readJsonSafe(res);
    if (!res.ok) return toast.error(formatApiError(data, fallback));

    setTemplateModalOpen(false);
    await load();
    toast.success(templateEditingId ? "Template updated" : "Template created");
  }

  async function deletePersona(id: string) {
    const res = await fetch(`/api/personalities/${id}`, { method: "DELETE" });
    const data = await readJsonSafe(res);
    if (!res.ok) return toast.error(formatApiError(data, "Could not delete persona"));
    await load();
    toast.success("Persona deleted");
  }

  async function deleteTemplate(id: string) {
    const res = await fetch(`/api/post-templates/${id}`, { method: "DELETE" });
    const data = await readJsonSafe(res);
    if (!res.ok) return toast.error(formatApiError(data, "Could not delete template"));
    await load();
    toast.success("Template deleted");
  }

  return (
    <main className="min-h-screen bg-muted/30 p-6">
      <Toaster richColors position="top-right" />
      <div className="mx-auto max-w-7xl space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Settings</CardTitle>
              <CardDescription>Manage Personas and Post Templates separately.</CardDescription>
            </div>
            <Button asChild variant="outline"><Link href="/"><ArrowLeft className="mr-1 size-4" />Back to Queue</Link></Button>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2"><User className="size-4" />Personas</CardTitle>
                <CardDescription>Language, tone, and personality.</CardDescription>
              </div>
              <Button variant="outline" onClick={openPersonaCreate}><Plus className="size-4" />New</Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {personalities.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-md border p-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <div className="flex items-center gap-2">
                      {p.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                      <span className="text-xs text-muted-foreground">{p.tonePreset}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon-sm" aria-label={`Edit ${p.name}`} title={`Edit ${p.name}`} onClick={() => openPersonaEdit(p)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="destructive" size="icon-sm" aria-label={`Delete ${p.name}`} title={`Delete ${p.name}`} disabled={p.isDefault} onClick={() => deletePersona(p.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2"><FileText className="size-4" />Post Templates</CardTitle>
                <CardDescription>Prompt that controls output structure.</CardDescription>
              </div>
              <Button variant="outline" onClick={openTemplateCreate}><Plus className="size-4" />New</Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {templates.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-md border p-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium">{t.name}</p>
                    <div className="flex items-center gap-2">
                      {t.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                      <span className="text-xs text-muted-foreground truncate max-w-[220px]">{t.prompt}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon-sm" aria-label={`Edit ${t.name}`} title={`Edit ${t.name}`} onClick={() => openTemplateEdit(t)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="destructive" size="icon-sm" aria-label={`Delete ${t.name}`} title={`Delete ${t.name}`} disabled={t.isDefault} onClick={() => deleteTemplate(t.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={personaModalOpen} onOpenChange={setPersonaModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{personaEditingId ? "Edit Persona" : "New Persona"}</DialogTitle>
            <DialogDescription>Define language, tone, and personality style.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2"><Label>Name</Label><Input value={pName} onChange={(e) => setPName(e.target.value)} /></div>
            <div className="space-y-2">
              <Label>Tone preset</Label>
              <Select value={pTonePreset} onValueChange={setPTonePreset}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TONE_OPTIONS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Tone rules</Label><Textarea className="min-h-28" value={pToneRules} onChange={(e) => setPToneRules(e.target.value)} /></div>
            <div className="space-y-2"><Label>Style notes</Label><Textarea className="min-h-20" value={pStyleNotes} onChange={(e) => setPStyleNotes(e.target.value)} /></div>
            <Button onClick={savePersona}><Save className="size-4" />{personaEditingId ? "Save changes" : "Create persona"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{templateEditingId ? "Edit Template" : "New Template"}</DialogTitle>
            <DialogDescription>Define structure prompt for final post output.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2"><Label>Name</Label><Input value={tName} onChange={(e) => setTName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Prompt</Label><Textarea className="min-h-80" value={tPrompt} onChange={(e) => setTPrompt(e.target.value)} /></div>
            <Button onClick={saveTemplate}><Save className="size-4" />{templateEditingId ? "Save changes" : "Create template"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
