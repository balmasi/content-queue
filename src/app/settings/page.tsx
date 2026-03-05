"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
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

const TONE_OPTIONS = [
  { value: "AUTHENTIC_AUTHORITY", label: "Authentic Authority" },
  { value: "TEACHER_OPERATOR", label: "Teacher-Operator" },
  { value: "FOUNDER_STRAIGHT_TALK", label: "Founder Straight Talk" },
];

export default function SettingsPage() {
  const personalities = useQuery(api.personalities.list, {}) ?? [];
  const templates = useQuery(api.postTemplates.list, {}) ?? [];

  const ensureDefaults = useMutation(api.defaults.ensureDefaults);
  const createPersonality = useMutation(api.personalities.create);
  const updatePersonality = useMutation(api.personalities.update);
  const removePersonality = useMutation(api.personalities.remove);
  const createTemplate = useMutation(api.postTemplates.create);
  const updateTemplate = useMutation(api.postTemplates.update);
  const removeTemplate = useMutation(api.postTemplates.remove);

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

  useEffect(() => {
    ensureDefaults({});
  }, [ensureDefaults]);

  function openPersonaCreate() {
    setPersonaEditingId(null);
    setPName("");
    setPTonePreset("AUTHENTIC_AUTHORITY");
    setPToneRules("Write in first person. Be direct, conversational, and practical.");
    setPStyleNotes("Short paragraphs, no fluff, concrete takeaway.");
    setPersonaModalOpen(true);
  }

  function openPersonaEdit(p: any) {
    setPersonaEditingId(p._id);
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

  function openTemplateEdit(t: any) {
    setTemplateEditingId(t._id);
    setTName(t.name);
    setTPrompt(t.prompt);
    setTemplateModalOpen(true);
  }

  async function savePersona() {
    try {
      if (personaEditingId) {
        await updatePersonality({
          id: personaEditingId as any,
          name: pName,
          tonePreset: pTonePreset,
          toneRules: pToneRules,
          styleNotes: pStyleNotes,
        });
        toast.success("Persona updated");
      } else {
        await createPersonality({
          name: pName,
          tonePreset: pTonePreset,
          toneRules: pToneRules,
          styleNotes: pStyleNotes,
        });
        toast.success("Persona created");
      }
      setPersonaModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save persona");
    }
  }

  async function saveTemplate() {
    try {
      if (templateEditingId) {
        await updateTemplate({
          id: templateEditingId as any,
          name: tName,
          prompt: tPrompt,
        });
        toast.success("Template updated");
      } else {
        await createTemplate({
          name: tName,
          prompt: tPrompt,
        });
        toast.success("Template created");
      }
      setTemplateModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save template");
    }
  }

  async function deletePersona(id: string) {
    try {
      await removePersonality({ id: id as any });
      toast.success("Persona deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete persona");
    }
  }

  async function deleteTemplate(id: string) {
    try {
      await removeTemplate({ id: id as any });
      toast.success("Template deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete template");
    }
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
            <Button asChild variant="outline">
              <Link href="/">
                <ArrowLeft className="mr-1 size-4" />Back to Queue
              </Link>
            </Button>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="size-4" />Personas
                </CardTitle>
                <CardDescription>Language, tone, and personality.</CardDescription>
              </div>
              <Button variant="outline" onClick={openPersonaCreate}>
                <Plus className="size-4" />New
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {personalities.map((p: any) => (
                <div key={p._id} className="flex items-center justify-between rounded-md border p-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <div className="flex items-center gap-2">
                      {p.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                      <span className="text-xs text-muted-foreground">{p.tonePreset}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon-sm" onClick={() => openPersonaEdit(p)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="destructive" size="icon-sm" disabled={p.isDefault} onClick={() => deletePersona(p._id)}>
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
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="size-4" />Post Templates
                </CardTitle>
                <CardDescription>Prompt that controls output structure.</CardDescription>
              </div>
              <Button variant="outline" onClick={openTemplateCreate}>
                <Plus className="size-4" />New
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {templates.map((t: any) => (
                <div key={t._id} className="flex items-center justify-between rounded-md border p-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium">{t.name}</p>
                    <div className="flex items-center gap-2">
                      {t.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                      <span className="text-xs text-muted-foreground truncate max-w-[220px]">{t.prompt}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon-sm" onClick={() => openTemplateEdit(t)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="destructive" size="icon-sm" disabled={t.isDefault} onClick={() => deleteTemplate(t._id)}>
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
