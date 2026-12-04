import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Pencil, Laptop, XCircle, GripVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ComputerListing, SPEC_FIELDS } from "@/lib/computerListings";

type Form = Record<string, any>;
const emptyForm: Form = {
  title: "", brand: "", model: "", device_type: "Dizüstü", cpu: "", gpu: "", ram: "", storage: "",
  screen: "", os: "", condition: "Sıfır", warranty: "", price: "", stock: 1, description: "",
  features: [] as string[], image_urls: [] as string[], is_active: true, sort_order: 0,
};

const ComputerShowcaseManager = () => {
  const [items, setItems] = useState<ComputerListing[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [newFeature, setNewFeature] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const { toast } = useToast();

  const fetchItems = useCallback(async () => {
    const { data } = await supabase.from("computer_listings").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    if (data) setItems(data as unknown as ComputerListing[]);
  }, []);
  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const name = `computers/${crypto.randomUUID()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("product-images").upload(name, file);
      if (error) { toast({ title: "Görsel yüklenemedi", description: error.message, variant: "destructive" }); continue; }
      urls.push(supabase.storage.from("product-images").getPublicUrl(name).data.publicUrl);
    }
    setForm(p => ({ ...p, image_urls: [...p.image_urls, ...urls] }));
    setUploading(false);
    e.target.value = "";
  };

  const onImgDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    setForm(p => { const u = [...p.image_urls]; const [m] = u.splice(dragIdx, 1); u.splice(idx, 0, m); return { ...p, image_urls: u }; });
    setDragIdx(idx);
  };

  const resetForm = () => { setForm(emptyForm); setEditingId(null); setShowForm(false); setNewFeature(""); };

  const handleSave = async () => {
    if (!form.title.trim()) { toast({ title: "İlan başlığı zorunludur", variant: "destructive" }); return; }
    const payload: any = { ...form, title: form.title.trim(), price: parseFloat(form.price) || null };
    SPEC_FIELDS.forEach(f => { payload[f.key] = (form[f.key as string] || "").trim() || null; });
    payload.description = form.description.trim() || null;
    const { error } = editingId
      ? await supabase.from("computer_listings").update(payload).eq("id", editingId)
      : await supabase.from("computer_listings").insert(payload);
    if (error) { toast({ title: "Kaydedilemedi", description: error.message, variant: "destructive" }); return; }
    toast({ title: editingId ? "Bilgisayar güncellendi!" : "Bilgisayar eklendi!" });
    resetForm();
    fetchItems();
  };

  const startEdit = (c: ComputerListing) => {
    const f: Form = { ...emptyForm };
    Object.keys(emptyForm).forEach(k => { const v = (c as any)[k]; f[k] = v ?? emptyForm[k]; });
    f.price = c.price?.toString() || "";
    setForm(f); setEditingId(c.id); setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu bilgisayar ilanı silinsin mi?")) return;
    await supabase.from("computer_listings").delete().eq("id", id);
    toast({ title: "İlan silindi" });
    fetchItems();
  };

  const addFeature = () => {
    if (!newFeature.trim()) return;
    setForm(p => ({ ...p, features: [...p.features, newFeature.trim()] }));
    setNewFeature("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Bilgisayar Vitrini</h2>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(!showForm); }} className="gap-1">
          <Plus className="h-4 w-4" /> Yeni Bilgisayar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Buraya eklediğin bilgisayarlar ana sayfada ve "Bilgisayarlar" sayfasında görünür.</p>

      {showForm && (
        <Card className="border-primary/30 animate-fade-in">
          <CardHeader><CardTitle className="text-lg">{editingId ? "Bilgisayarı Düzenle" : "Yeni Bilgisayar Ekle"}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="İlan Başlığı * (örn: Asus Vivobook 15 i5 16GB)" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} maxLength={120} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPEC_FIELDS.map(f => (
                <div key={f.key}>
                  <p className="text-xs text-muted-foreground mb-1">{f.label}</p>
                  <Input placeholder={f.placeholder} value={form[f.key as string] || ""} onChange={e => setForm({ ...form, [f.key]: e.target.value })} maxLength={100} />
                </div>
              ))}
              <div>
                <p className="text-xs text-muted-foreground mb-1">Fiyat (₺)</p>
                <Input type="number" min={0} value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Stok Adedi</p>
                <Input type="text" inputMode="numeric" value={form.stock} onChange={e => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">İlan Sırası (küçük sayı önce görünür)</p>
                <Input type="text" inputMode="numeric" value={form.sort_order} onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <Textarea placeholder="Açıklama / detaylar" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} rows={4} />

            <div>
              <p className="text-sm text-muted-foreground mb-2">Ek Özellikler (örn: Arkadan aydınlatmalı klavye, Wi-Fi 6)</p>
              <div className="flex gap-2 mb-2">
                <Input placeholder="Özellik ekle" value={newFeature} onChange={e => setNewFeature(e.target.value)} onKeyDown={e => e.key === "Enter" && addFeature()} maxLength={100} />
                <Button size="sm" variant="outline" onClick={addFeature}><Plus className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.features.map((f: string, i: number) => (
                  <Badge key={i} variant="secondary" className="gap-1">
                    {f}
                    <button onClick={() => setForm({ ...form, features: form.features.filter((_: string, j: number) => j !== i) })}><XCircle className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground mb-2">Görseller (sürükleyerek sırala, ilki kapak olur)</p>
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary/10 file:text-primary mb-3" />
              {uploading && <p className="text-xs text-primary animate-pulse">Görseller yükleniyor...</p>}
              <div className="flex flex-wrap gap-3 mt-2">
                {form.image_urls.map((url: string, idx: number) => (
                  <div key={url} draggable onDragStart={() => setDragIdx(idx)} onDragOver={e => onImgDragOver(e, idx)} onDragEnd={() => setDragIdx(null)}
                    className={`relative group w-24 h-24 rounded-lg overflow-hidden border-2 cursor-grab ${dragIdx === idx ? "border-primary opacity-70" : "border-border"}`}>
                    <img src={url} alt={`Görsel ${idx + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1">
                      <GripVertical className="h-4 w-4 text-white" />
                      <button onClick={() => setForm({ ...form, image_urls: form.image_urls.filter((_: string, i: number) => i !== idx) })} className="p-1 rounded-full bg-destructive/80"><XCircle className="h-3 w-3 text-white" /></button>
                    </div>
                    <span className="absolute bottom-0.5 left-1 text-[10px] text-white bg-black/60 px-1 rounded">{idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="accent-primary" />
              Aktif (sitede görünsün)
            </label>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetForm}>İptal</Button>
              <Button onClick={handleSave} disabled={uploading}>{editingId ? "Güncelle" : "Kaydet"}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Henüz bilgisayar eklenmedi.</p>
      ) : (
        <div className="space-y-2">
          {items.map(c => (
            <Card key={c.id} className="border-border/50">
              <CardContent className="p-3 flex items-center gap-3">
                {c.image_urls?.[0] ? <img src={c.image_urls[0]} alt={c.title} className="w-16 h-16 object-cover rounded-lg" /> : <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center"><Laptop className="h-6 w-6 text-muted-foreground" /></div>}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{c.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{[c.cpu, c.ram, c.storage, c.gpu].filter(Boolean).join(" · ")}</p>
                  <div className="flex gap-2 mt-1 text-xs">
                    {c.price ? <span className="text-primary font-semibold">{c.price.toLocaleString("tr-TR")}₺</span> : null}
                    <span className="text-muted-foreground">Stok: {c.stock}</span>
                    <span className="text-muted-foreground">{c.image_urls?.length || 0} görsel</span>
                    {!c.is_active && <Badge variant="outline" className="text-[10px]">Pasif</Badge>}
                  </div>
                </div>
                <Button size="icon" variant="ghost" onClick={() => startEdit(c)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ComputerShowcaseManager;
