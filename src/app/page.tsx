"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { toast, Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GripVertical, Settings, Sparkles, Plus, ArrowRight } from "lucide-react";

type Status = "INBOX" | "DRAFTING" | "REVIEW" | "POSTED";
type Item = { id: string; url: string; comment: string; status: Status; drafts: { id: string; text: string }[] };
type Personality = { id: string; name: string; isDefault: boolean };
type PostTemplate = { id: string; name: string; isDefault: boolean };

const COLUMNS: { key: Status; label: string }[] = [
  { key: "INBOX", label: "Inbox" },
  { key: "DRAFTING", label: "Drafting" },
  { key: "REVIEW", label: "Review" },
  { key: "POSTED", label: "Posted" },
];

function DroppableColumn({ status, children }: { status: Status; children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: `col-${status}` });

  return (
    <CardContent
      ref={setNodeRef}
      className={`space-y-3 min-h-32 rounded-md transition ${isOver ? "bg-muted/60" : ""}`}
    >
      {children}
    </CardContent>
  );
}

function DraggableItemCard({ item, isMobile, onGenerate, onMove }: {
  item: Item;
  isMobile: boolean;
  onGenerate: (id: string) => void;
  onMove: (id: string, status: Status) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    disabled: isMobile,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="rounded-md border bg-background p-3 text-sm shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <a href={item.url} target="_blank" rel="noreferrer" className="line-clamp-1 text-blue-600 hover:underline">{item.url}</a>
        {!isMobile ? (
          <div
            {...listeners}
            {...attributes}
            className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground cursor-grab active:cursor-grabbing"
            title="Drag to move"
          >
            <GripVertical className="size-3" />
          </div>
        ) : null}
      </div>

      <p className="mt-1 line-clamp-3 text-muted-foreground">{item.comment}</p>
      {item.drafts[0] ? <pre className="mt-2 max-h-24 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-xs">{item.drafts[0].text}</pre> : null}

      <div className="mt-2 flex flex-wrap gap-2">
        {item.status !== "REVIEW" && item.status !== "POSTED" ? (
          <Button size="sm" onClick={() => onGenerate(item.id)}><Sparkles className="size-3.5" />Generate</Button>
        ) : null}

        {isMobile
          ? COLUMNS.filter((c) => c.key !== item.status).map((target) => (
              <Button key={target.key} size="sm" variant="outline" onClick={() => onMove(item.id, target.key)}>
                <ArrowRight className="size-3.5" />{target.label}
              </Button>
            ))
          : null}
      </div>
    </div>
  );
}

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [postTemplates, setPostTemplates] = useState<PostTemplate[]>([]);

  const [url, setUrl] = useState("");
  const [comment, setComment] = useState("");
  const [personalityId, setPersonalityId] = useState("");
  const [postTemplateId, setPostTemplateId] = useState("");
  const [loadingAdd, setLoadingAdd] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const byStatus = useMemo(() => {
    return COLUMNS.reduce((acc, col) => {
      acc[col.key] = items.filter((i) => i.status === col.key);
      return acc;
    }, {} as Record<Status, Item[]>);
  }, [items]);

  const activeDragItem = useMemo(
    () => (activeDragId ? items.find((i) => i.id === activeDragId) ?? null : null),
    [activeDragId, items],
  );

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

    const pList: Personality[] = pData.personalities ?? [];
    const tList: PostTemplate[] = tData.postTemplates ?? [];

    setItems(itemsData.items ?? []);
    setPersonalities(pList);
    setPostTemplates(tList);

    const defaultP = pList.find((x) => x.isDefault) ?? pList[0];
    const defaultT = tList.find((x) => x.isDefault) ?? tList[0];

    if (!personalityId && defaultP) setPersonalityId(defaultP.id);
    if (!postTemplateId && defaultT) setPostTemplateId(defaultT.id);

    if (!itemsRes.ok || !personalitiesRes.ok || !templatesRes.ok) {
      toast.error("Some data failed to load.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    setLoadingAdd(true);

    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, comment, personalityId, postTemplateId }),
      });

      const data = await readJsonSafe(res);
      if (!res.ok) return toast.error(formatApiError(data, "Failed to add"));

      setUrl("");
      setComment("");
      await load();
      toast.success("Added to queue");
    } finally {
      setLoadingAdd(false);
    }
  }

  async function moveItem(id: string, status: Status) {
    const res = await fetch(`/api/items/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    const data = await readJsonSafe(res);
    if (!res.ok) return toast.error(formatApiError(data, "Move failed"));

    await load();
    toast.success(`Moved to ${status.toLowerCase()}`);
  }

  async function generateDraft(id: string) {
    const res = await fetch(`/api/items/${id}/generate`, { method: "POST" });
    const data = await readJsonSafe(res);

    if (!res.ok) return toast.error(formatApiError(data, "Generation failed"));

    await load();
    toast.success("Draft generated");
  }

  function resolveDropStatus(overId: string | number | null | undefined): Status | null {
    if (!overId) return null;
    const over = String(overId);

    if (over.startsWith("col-")) {
      return over.replace("col-", "") as Status;
    }

    return items.find((i) => i.id === over)?.status ?? null;
  }

  async function handleDragEnd(event: DragEndEvent) {
    const sourceId = String(event.active.id);
    setActiveDragId(null);

    const sourceItem = items.find((i) => i.id === sourceId);
    const targetStatus = resolveDropStatus(event.over?.id);

    if (!sourceItem || !targetStatus || sourceItem.status === targetStatus) return;

    setItems((prev) => prev.map((it) => (it.id === sourceId ? { ...it, status: targetStatus } : it)));
    await moveItem(sourceId, targetStatus);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
  }

  const board = (
    <div className="grid gap-4 md:grid-cols-4">
      {COLUMNS.map((col) => (
        <Card key={col.key}>
          <CardHeader className="pb-2"><CardTitle className="text-base">{col.label}</CardTitle></CardHeader>
          <DroppableColumn status={col.key}>
            {byStatus[col.key]?.length ? byStatus[col.key].map((item) => (
              <DraggableItemCard key={item.id} item={item} isMobile={isMobile} onGenerate={generateDraft} onMove={moveItem} />
            )) : <p className="text-xs text-muted-foreground">No items</p>}
          </DroppableColumn>
        </Card>
      ))}
    </div>
  );

  return (
    <main className="min-h-screen bg-muted/30 p-6">
      <Toaster richColors position="top-right" />
      <div className="mx-auto max-w-7xl space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><Sparkles className="size-4" />LinkedIn Content Queue</CardTitle>
              <CardDescription>
                Use Persona for voice, Template for structure.
                {!isMobile ? " Drag cards between columns to move status." : ""}
              </CardDescription>
            </div>
            <Button asChild variant="outline"><Link href="/settings"><Settings className="size-4" />Settings</Link></Button>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">New Queue Item</CardTitle>
            <CardDescription>Add a source URL and angle.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={createItem} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Source URL</Label>
                  <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" required />
                </div>
                <div className="space-y-2">
                  <Label>Angle / Notes</Label>
                  <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What to emphasize" required />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Persona (voice)</Label>
                  <Select value={personalityId} onValueChange={setPersonalityId}>
                    <SelectTrigger><SelectValue placeholder="Select persona" /></SelectTrigger>
                    <SelectContent>
                      {personalities.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}{p.isDefault ? " (default)" : ""}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Post template (structure)</Label>
                  <Select value={postTemplateId} onValueChange={setPostTemplateId}>
                    <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
                    <SelectContent>
                      {postTemplates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}{t.isDefault ? " (default)" : ""}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button disabled={loadingAdd}><Plus className="size-4" />{loadingAdd ? "Adding..." : "Add to Queue"}</Button>
            </form>
          </CardContent>
        </Card>

        {isMobile ? board : (
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            {board}
            <DragOverlay>
              {activeDragItem ? (
                <div className="rounded-md border bg-background p-3 text-sm shadow-lg">
                  <p className="line-clamp-1 text-blue-600">{activeDragItem.url}</p>
                  <p className="mt-1 line-clamp-2 text-muted-foreground">{activeDragItem.comment}</p>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>
    </main>
  );
}
