import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Trash2, Pencil, Monitor, CheckCircle2, Undo2, Printer,
  Cpu, MemoryStick, HardDrive, CalendarDays, TrendingUp, Package, GripVertical,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import PaymentMethodSelector from "@/components/PaymentMethodSelector";
import { PaymentMethod } from "@/types/serviceJob";
import { exportJobPdf } from "@/lib/jobPdf";
import { Peripheral, PERIPHERAL_TYPES, computerRevenue, computerProfit, computerPayment } from "@/lib/computerTotals";

interface ComputerSale {
  id: string;
  brand: string;
  model: string;
  serial_number: string;
  cpu: string;
  gpu: string;
  ram_gb: string;
  storage: string;
  os: string;
  condition: string;
  purchase_date: string;
  purchase_price: number;
  supplier: string;
  warranty_months: number;
  accessories: string;
  notes: string;
  status: string; // stokta | satildi
  sale_price: number | null;
  sale_date: string | null;
  buyer_name: string;
  buyer_phone: string;
  buyer_address: string;
  payment_method: string;
  installments: number;
  created_at: string;
  peripherals?: Peripheral[];
  paid_amount?: number | null;
  promised_payment_date?: string | null;
  sale_warranty_months?: number | null;
  invoice_no?: string | null;
  sort_order?: number;
}

const emptyForm = {
  brand: "",
  model: "",
  serial_number: "",
  cpu: "",
  gpu: "",
  ram_gb: "",
  storage: "",
  os: "",
  condition: "yeni",
  purchase_date: new Date().toISOString().slice(0, 10),
  purchase_price: "",
  supplier: "",
  warranty_months: "24",
  accessories: "",
  notes: "",
};

const emptySaleForm = {
  sale_price: "",
  sale_date: new Date().toISOString().slice(0, 10),
  buyer_name: "",
  buyer_phone: "",
  buyer_address: "",
  payment_method: "nakit" as PaymentMethod,
  installments: 1,
  paid_amount: "",
  promised_payment_date: "",
  sale_warranty_months: "12",
  invoice_no: "",
};

const CONDITION_LABELS: Record<string, string> = {
  yeni: "Yeni",
  ikinci_el: "2. El",
  yenilenmis: "Yenilenmiş",
};

const payState = computerPayment;

const warrantyEnd = (c: ComputerSale) => {
  if (!c.sale_date || !c.sale_warranty_months) return null;
  const d = new Date(c.sale_date);
  d.setMonth(d.getMonth() + c.sale_warranty_months);
  return d;
};


const ComputerSalesManager = () => {
  const [computers, setComputers] = useState<ComputerSale[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sellingId, setSellingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [periphs, setPeriphs] = useState<Peripheral[]>([]);
  const [saleForm, setSaleForm] = useState(emptySaleForm);
  const [payInputs, setPayInputs] = useState<Record<string, string>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const { toast } = useToast();

  const saleTotal = (c: ComputerSale) => computerRevenue({ ...c, sale_price: parseFloat(saleForm.sale_price) || 0 });

  const fetchData = useCallback(async () => {
    const { data, error } = await (supabase as any)
      .from("computer_sales")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) toast({ title: "Bilgisayar kayıtları alınamadı", description: error.message, variant: "destructive" });
    else if (data) setComputers(data as ComputerSale[]);
  }, [toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Sürükleyerek sıralama: yeni sıra hepsine yazılır, sayfa yenilense de korunur
  const handleDropOn = async (targetId: string) => {
    const sourceId = dragId;
    setDragId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;
    const ordered = [...computers];
    const from = ordered.findIndex(c => c.id === sourceId);
    const to = ordered.findIndex(c => c.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    const withOrder = ordered.map((c, i) => ({ ...c, sort_order: i }));
    setComputers(withOrder);
    await Promise.all(
      withOrder.map(c => (supabase as any).from("computer_sales").update({ sort_order: c.sort_order }).eq("id", c.id))
    );
    toast({ title: "Sıralama kaydedildi" });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setPeriphs([]);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.brand.trim() || !form.model.trim()) {
      toast({ title: "Marka ve model zorunludur", variant: "destructive" });
      return;
    }
    const payload = {
      brand: form.brand.trim(),
      model: form.model.trim(),
      serial_number: form.serial_number.trim(),
      cpu: form.cpu.trim(),
      gpu: form.gpu.trim(),
      ram_gb: form.ram_gb.trim(),
      storage: form.storage.trim(),
      os: form.os.trim(),
      condition: form.condition,
      purchase_date: form.purchase_date || new Date().toISOString(),
      purchase_price: parseFloat(form.purchase_price) || 0,
      supplier: form.supplier.trim(),
      warranty_months: parseInt(form.warranty_months) || 0,
      accessories: form.accessories.trim(),
      notes: form.notes.trim(),
      peripherals: periphs.map(p => ({ ...p, name: p.name.trim(), sale_price: p.sale_mode === "ayri" ? p.sale_price : 0 })),
    };
    if (editingId) {
      await (supabase as any).from("computer_sales").update(payload).eq("id", editingId);
      toast({ title: "Bilgisayar güncellendi!" });
    } else {
      await (supabase as any).from("computer_sales").insert({ ...payload, status: "stokta" });
      toast({ title: "Bilgisayar kaydedildi!" });
    }
    resetForm();
    await fetchData();
  };

  const handleEdit = (c: ComputerSale) => {
    setEditingId(c.id);
    setForm({
      brand: c.brand,
      model: c.model,
      serial_number: c.serial_number || "",
      cpu: c.cpu || "",
      gpu: c.gpu || "",
      ram_gb: c.ram_gb || "",
      storage: c.storage || "",
      os: c.os || "",
      condition: c.condition || "yeni",
      purchase_date: c.purchase_date?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      purchase_price: c.purchase_price?.toString() || "",
      supplier: c.supplier || "",
      warranty_months: c.warranty_months?.toString() || "24",
      accessories: c.accessories || "",
      notes: c.notes || "",
    });
    setPeriphs(c.peripherals || []);
    setShowForm(true);
    setSellingId(null);
  };

  const handleMarkSold = async (id: string) => {
    if (!saleForm.sale_price || parseFloat(saleForm.sale_price) <= 0) {
      toast({ title: "Satış fiyatı girin", variant: "destructive" });
      return;
    }
    const c = computers.find(x => x.id === id);
    const total = c ? saleTotal(c) : parseFloat(saleForm.sale_price);
    const { error } = await (supabase as any).from("computer_sales").update({
      status: "satildi",
      sale_price: parseFloat(saleForm.sale_price),
      sale_date: saleForm.sale_date || new Date().toISOString(),
      buyer_name: saleForm.buyer_name.trim(),
      buyer_phone: saleForm.buyer_phone.trim(),
      buyer_address: saleForm.buyer_address.trim(),
      payment_method: saleForm.payment_method,
      installments: saleForm.installments,
      paid_amount: Math.max(0, Math.min(total, parseFloat(saleForm.paid_amount) || 0)),
      promised_payment_date: saleForm.promised_payment_date || null,
      sale_warranty_months: parseInt(saleForm.sale_warranty_months) || 0,
      invoice_no: saleForm.invoice_no.trim(),
    }).eq("id", id);
    if (error) {
      toast({ title: "Satış kaydedilemedi", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Satış olarak işaretlendi!" });
    setSellingId(null);
    setSaleForm(emptySaleForm);
    await fetchData();
  };

  const updatePaid = async (c: ComputerSale, amount: number) => {
    const paidAmount = computerPayment({ ...c, paid_amount: amount }).paid;
    const { error } = await (supabase as any).from("computer_sales").update({ paid_amount: paidAmount }).eq("id", c.id);
    if (error) {
      toast({ title: "Tahsilat kaydedilemedi", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: amount >= computerRevenue(c) ? "Ödendi olarak işaretlendi" : amount === 0 ? "Ödenmedi olarak işaretlendi" : "Tahsilat kaydedildi" });
    await fetchData();
  };

  const handleUndoSale = async (id: string) => {
    await (supabase as any).from("computer_sales").update({
      status: "stokta",
      sale_price: null,
      sale_date: null,
      buyer_name: "",
      buyer_phone: "",
      buyer_address: "",
      paid_amount: 0,
      promised_payment_date: null,
      sale_warranty_months: 0,
      invoice_no: "",
    }).eq("id", id);
    toast({ title: "Satış geri alındı, stokta" });
    await fetchData();
  };

  const handleDelete = async (id: string) => {
    await (supabase as any).from("computer_sales").delete().eq("id", id);
    toast({ title: "Kayıt silindi" });
    await fetchData();
  };

  const handlePrint = (c: ComputerSale) => {
    const sold = c.status === "satildi";
    const payment = payState(c);
    const paymentStatus = payment.status === "paid" ? "Ödendi" : payment.status === "partial" ? "Kısmi Ödendi" : "Ödenmedi";
    const paymentLabel =
      c.payment_method === "kart" ? "Kredi Kartı" :
      c.payment_method === "taksit" ? `Taksit (${c.installments} ay)` : "Nakit";
    exportJobPdf({
      docTitle: "Bilgisayar Satış Formu",
      headerCode: c.serial_number || undefined,
      statusLabel: sold ? "Satıldı" : "Stokta",
      paymentBadge: sold ? paymentStatus : undefined,
      sections: [
        {
          heading: "Bilgisayar Bilgileri",
          fields: [
            { label: "Marka", value: c.brand },
            { label: "Model", value: c.model },
            { label: "Seri No", value: c.serial_number || "—" },
            { label: "Durum", value: CONDITION_LABELS[c.condition] || c.condition },
            { label: "Garanti", value: c.warranty_months ? `${c.warranty_months} ay` : "—" },
            { label: "İşletim Sistemi", value: c.os || "—" },
          ],
        },
        {
          heading: "Teknik Özellikler",
          fields: [
            { label: "İşlemci", value: c.cpu || "—" },
            { label: "Ekran Kartı", value: c.gpu || "—" },
            { label: "RAM", value: c.ram_gb || "—" },
            { label: "Depolama", value: c.storage || "—" },
          ],
        },
        ...(c.accessories
          ? [{ heading: "Aksesuarlar", text: c.accessories }]
          : []),
        ...((c.peripherals || []).length
          ? [{
              heading: "Çevre Birimleri",
              fields: (c.peripherals || []).map(p => ({
                label: `${PERIPHERAL_TYPES[p.type] || p.type}${p.name ? ` – ${p.name}` : ""}`,
                value: p.sale_mode === "ayri" ? `Ayrı satış: ${(p.sale_price || 0).toLocaleString("tr-TR")}₺` : "Sete dahil",
              })),
            }]
          : []),
        ...(sold
          ? [{
              heading: "Satış ve Ödeme Bilgileri",
              fields: [
                { label: "Set Fiyatı", value: `${(c.sale_price || 0).toLocaleString("tr-TR")}₺` },
                ...(computerRevenue(c) !== (c.sale_price || 0)
                  ? [{ label: "Toplam Tutar", value: `${computerRevenue(c).toLocaleString("tr-TR")}₺` }]
                  : []),
                { label: "Satış Tarihi", value: c.sale_date ? new Date(c.sale_date).toLocaleDateString("tr-TR") : "—" },
                { label: "Ödeme Yöntemi", value: paymentLabel },
                { label: "Ödeme Durumu", value: paymentStatus },
                { label: "Ödenen Tutar", value: `${payment.paid.toLocaleString("tr-TR")}₺` },
                { label: "Kalan Borç", value: `${payment.remaining.toLocaleString("tr-TR")}₺` },
                ...(payment.remaining > 0 ? [{ label: "Söz Verilen Ödeme Günü", value: c.promised_payment_date ? new Date(c.promised_payment_date).toLocaleDateString("tr-TR") : "Ödeme bekleniyor" }] : []),
                { label: "Müşteriye Garanti", value: c.sale_warranty_months ? `${c.sale_warranty_months} ay` : "—" },
                ...(c.invoice_no ? [{ label: "Fatura / Fiş No", value: c.invoice_no }] : []),
              ],
            },
            {
              heading: "Alan Müşteri",
              fields: [
                { label: "Ad Soyad", value: c.buyer_name || "—" },
                { label: "Telefon", value: c.buyer_phone || "—" },
                { label: "Adres", value: c.buyer_address || "—" },
              ],
            }]
          : []),
        ...(c.notes ? [{ heading: "Notlar", text: c.notes }] : []),
      ],
      fileName: `Bilgisayar_${c.brand}_${c.model}`,
    });
  };

  const inStock = computers.filter(c => c.status === "stokta");
  const sold = computers.filter(c => c.status === "satildi");
  const totalRevenue = sold.reduce((s, c) => s + computerRevenue(c), 0);
  const totalNetProfit = sold.reduce((s, c) => s + computerProfit(c), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Bilgisayar Satışları</h2>
        <Button size="sm" onClick={() => { if (showForm) resetForm(); else { setShowForm(true); setSellingId(null); } }} className="gap-1">
          <Plus className="h-4 w-4" /> Bilgisayar Ekle
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-border/50 sm:order-last">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <CalendarDays className="h-4 w-4 text-amber-400" />
              <span className="text-[11px] text-muted-foreground font-medium">Bekleyen Alacak</span>
            </div>
            <p className="text-lg font-bold text-amber-400">{sold.reduce((s, c) => s + payState(c).remaining, 0).toLocaleString("tr-TR")}₺</p>
            <p className="text-[11px] text-muted-foreground">{sold.filter(c => payState(c).remaining > 0).length} satışta borç var</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <Package className="h-4 w-4 text-primary" />
              <span className="text-[11px] text-muted-foreground font-medium">Stokta</span>
            </div>
            <p className="text-lg font-bold text-foreground">{inStock.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span className="text-[11px] text-muted-foreground font-medium">Satılan</span>
            </div>
            <p className="text-lg font-bold text-foreground">{sold.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-[11px] text-muted-foreground font-medium">Satış Geliri</span>
            </div>
            <p className="text-lg font-bold text-foreground">{totalRevenue.toLocaleString("tr-TR")}₺</p>
            <p className={`text-[11px] font-semibold ${totalNetProfit >= 0 ? "text-green-400" : "text-red-400"}`}>Net Kâr: {totalNetProfit.toLocaleString("tr-TR")}₺</p>
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <Card className="border-primary/30 animate-fade-in">
          <CardHeader>
            <CardTitle className="text-lg">{editingId ? "Bilgisayarı Düzenle" : "Yeni Bilgisayar"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Marka * (ör. Lenovo)" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} maxLength={60} />
              <Input placeholder="Model * (ör. IdeaPad 3)" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} maxLength={80} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Seri Numarası" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} maxLength={60} />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Durum</p>
                <select
                  value={form.condition}
                  onChange={e => setForm({ ...form, condition: e.target.value })}
                  className="w-full rounded-lg border border-border bg-card text-foreground px-3 py-2 text-sm"
                >
                  <option value="yeni">Yeni</option>
                  <option value="ikinci_el">2. El</option>
                  <option value="yenilenmis">Yenilenmiş</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="İşlemci (ör. i5-1235U)" value={form.cpu} onChange={e => setForm({ ...form, cpu: e.target.value })} maxLength={80} />
              <Input placeholder="Ekran Kartı (ör. RTX 3050)" value={form.gpu} onChange={e => setForm({ ...form, gpu: e.target.value })} maxLength={80} />
              <Input placeholder="RAM (ör. 16 GB DDR4)" value={form.ram_gb} onChange={e => setForm({ ...form, ram_gb: e.target.value })} maxLength={40} />
              <Input placeholder="Depolama (ör. 512 GB SSD)" value={form.storage} onChange={e => setForm({ ...form, storage: e.target.value })} maxLength={40} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="İşletim Sistemi (ör. Windows 11)" value={form.os} onChange={e => setForm({ ...form, os: e.target.value })} maxLength={60} />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Garanti (ay)</p>
                <Input type="number" value={form.warranty_months} onChange={e => setForm({ ...form, warranty_months: e.target.value })} min={0} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">📅 Alım Tarihi</p>
                <Input type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">💰 Alış Fiyatı (₺)</p>
                <Input type="number" value={form.purchase_price} onChange={e => setForm({ ...form, purchase_price: e.target.value })} min={0} />
              </div>
            </div>
            <Input placeholder="Tedarikçi / Alınan Yer" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} maxLength={100} />
            <Input placeholder="Aksesuarlar (ör. çanta, mouse, şarj aleti)" value={form.accessories} onChange={e => setForm({ ...form, accessories: e.target.value })} maxLength={200} />
            <div className="rounded-md border border-border/60 p-2 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">🖥️ Çevre Birimleri (monitör, klavye, mouse…)</p>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setPeriphs([...periphs, { id: crypto.randomUUID(), type: "monitor", name: "", purchase_price: 0, sale_mode: "set", sale_price: 0 }])}>
                  <Plus className="h-3 w-3 mr-1" />Ekle
                </Button>
              </div>
              {periphs.length === 0 && <p className="text-[11px] text-muted-foreground">Çevre birimi yok</p>}
              {periphs.map((p, i) => {
                const upd = (patch: Partial<Peripheral>) => setPeriphs(periphs.map((x, j) => j === i ? { ...x, ...patch } : x));
                return (
                  <div key={p.id} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end border-t border-border/40 pt-2">
                    <div>
                      <p className="text-[11px] text-muted-foreground mb-0.5">Tür</p>
                      <select className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm" value={p.type} onChange={e => upd({ type: e.target.value })}>
                        {Object.entries(PERIPHERAL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-[11px] text-muted-foreground mb-0.5">Marka / Model</p>
                      <Input value={p.name} onChange={e => upd({ name: e.target.value })} maxLength={100} placeholder="ör. Samsung 24&quot;" />
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground mb-0.5">Alış (₺)</p>
                      <Input type="number" min={0} value={p.purchase_price || ""} onChange={e => upd({ purchase_price: parseFloat(e.target.value) || 0 })} />
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground mb-0.5">Satış şekli</p>
                      <select className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm" value={p.sale_mode} onChange={e => upd({ sale_mode: e.target.value as Peripheral["sale_mode"] })}>
                        <option value="set">Sete dahil</option>
                        <option value="ayri">Ayrı satış</option>
                      </select>
                    </div>
                    <div className="flex gap-1 items-end">
                      {p.sale_mode === "ayri" ? (
                        <div className="flex-1">
                          <p className="text-[11px] text-muted-foreground mb-0.5">Satış (₺)</p>
                          <Input type="number" min={0} value={p.sale_price || ""} onChange={e => upd({ sale_price: parseFloat(e.target.value) || 0 })} />
                        </div>
                      ) : <div className="flex-1 text-[11px] text-muted-foreground pb-2">Set fiyatına dahil</div>}
                      <Button size="sm" variant="ghost" className="h-9 w-8 p-0" onClick={() => setPeriphs(periphs.filter((_, j) => j !== i))}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            <Textarea placeholder="Notlar" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={500} rows={2} />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetForm}>İptal</Button>
              <Button onClick={handleSave}>{editingId ? "Güncelle" : "Kaydet"}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Computer List */}
      <div className="space-y-2">
        {computers.length === 0 && <p className="text-center text-muted-foreground py-8">Henüz bilgisayar kaydı yok</p>}
        {computers.map(c => {
          const isSold = c.status === "satildi";
          return (
            <Card
              key={c.id}
              onDragOver={e => { if (!dragId) return; e.preventDefault(); if (dragOverId !== c.id) setDragOverId(c.id); }}
              onDrop={e => { if (!dragId) return; e.preventDefault(); handleDropOn(c.id); }}
              className={`border-border/50 transition-all ${isSold ? "opacity-90" : ""} ${dragId === c.id ? "opacity-50" : ""} ${dragOverId === c.id && dragId && dragId !== c.id ? "ring-2 ring-primary" : ""}`}
            >
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span
                    draggable
                    onDragStart={() => setDragId(c.id)}
                    onDragEnd={() => { setDragId(null); setDragOverId(null); }}
                    title="Sıralamak için bu simgeden sürükleyin"
                    className="mt-1 shrink-0 cursor-grab active:cursor-grabbing rounded p-1 -m-1 text-muted-foreground/60 hover:text-primary hover:bg-muted/60"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <Monitor className="h-3.5 w-3.5 text-primary" />
                      <span className="font-medium text-sm text-foreground">{c.brand} {c.model}</span>
                      <Badge className={`text-[11px] ${isSold
                        ? "bg-green-500/20 text-green-400 border-green-500/30"
                        : "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"}`}>
                        {isSold ? "Satıldı" : "Stokta"}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {CONDITION_LABELS[c.condition] || c.condition}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {c.cpu && <span className="flex items-center gap-1"><Cpu className="h-3 w-3" />{c.cpu}</span>}
                      {c.ram_gb && <span className="flex items-center gap-1"><MemoryStick className="h-3 w-3" />{c.ram_gb}</span>}
                      {c.storage && <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" />{c.storage}</span>}
                      {c.gpu && <span>🎮 {c.gpu}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <CalendarDays className="h-3 w-3 inline mr-1" />
                      Alım: {new Date(c.purchase_date).toLocaleDateString("tr-TR")} · Alış: {c.purchase_price.toLocaleString("tr-TR")}₺
                      {c.serial_number && <> · SN: {c.serial_number}</>}
                    </p>
                    {(c.peripherals || []).length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(c.peripherals || []).map(p => (
                          <Badge key={p.id} variant="outline" className={`text-[11px] ${p.sale_mode === "ayri" ? "border-amber-500/40 text-amber-400" : "border-primary/40 text-primary"}`}>
                            {PERIPHERAL_TYPES[p.type] || p.type}{p.name ? `: ${p.name}` : ""} · {p.sale_mode === "ayri" ? `Ayrı ${(p.sale_price || 0).toLocaleString("tr-TR")}₺` : "Sete dahil"}
                            {` (alış ${(p.purchase_price || 0).toLocaleString("tr-TR")}₺)`}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {isSold && (() => {
                      const np = computerProfit(c);
                      return (
                        <p className={`text-xs font-semibold mt-0.5 ${np >= 0 ? "text-green-400" : "text-red-400"}`}>
                          📈 Net Kâr: {np.toLocaleString("tr-TR")}₺
                        </p>
                      );
                    })()}
                    {isSold && (
                      <p className="text-xs text-green-400 mt-0.5">
                        💰 {computerRevenue(c).toLocaleString("tr-TR")}₺{computerRevenue(c) !== (c.sale_price || 0) && <> (set {(c.sale_price || 0).toLocaleString("tr-TR")}₺ + ayrı satışlar)</>} · {c.sale_date ? new Date(c.sale_date).toLocaleDateString("tr-TR") : ""}
                        {c.buyer_name && <> · 👤 {c.buyer_name}</>}
                        {c.buyer_phone && <> · <a href={`tel:${c.buyer_phone}`} className="underline">📞 {c.buyer_phone}</a></>}
                        {c.invoice_no && <> · 🧾 {c.invoice_no}</>}
                      </p>
                    )}
                    {isSold && (() => {
                      const ps = payState(c);
                      const wEnd = warrantyEnd(c);
                      const overdue = ps.remaining > 0 && c.promised_payment_date && new Date(c.promised_payment_date) < new Date(new Date().toDateString());
                      return (
                        <div className="mt-1.5 rounded-md border border-border/50 bg-muted/30 p-2 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <Badge className={`text-[11px] ${ps.status === "paid" ? "bg-green-500/20 text-green-400 border-green-500/30" : ps.status === "partial" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"}`}>
                              {ps.status === "paid" ? "✓ Ödendi" : ps.status === "partial" ? "Kısmi Ödendi" : "Ödenmedi"}
                            </Badge>
                            <span className="text-muted-foreground">Ödenen: <b className="text-foreground">{ps.paid.toLocaleString("tr-TR")}₺</b></span>
                            {ps.remaining > 0 && <span className="text-amber-400 font-semibold">Kalan: {ps.remaining.toLocaleString("tr-TR")}₺</span>}
                            {ps.remaining > 0 && (c.promised_payment_date
                              ? <span className={overdue ? "text-red-400 font-semibold" : "text-muted-foreground"}>{overdue ? "⚠️ Gecikti" : "📆 Söz"}: {new Date(c.promised_payment_date).toLocaleDateString("tr-TR")}</span>
                              : <span className="text-muted-foreground">⏳ Ödeme bekleniyor</span>)}
                            {wEnd && <span className={wEnd < new Date() ? "text-muted-foreground line-through" : "text-cyan-400"}>🛡️ Garanti: {wEnd.toLocaleDateString("tr-TR")}'e kadar</span>}
                          </div>
                          <div className="flex flex-wrap gap-1 items-center">
                            <Button size="sm" variant="outline" className="h-7 text-xs text-green-500 border-green-500/40" disabled={ps.status === "paid"} onClick={() => updatePaid(c, ps.total)}>Ödendi</Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs text-red-400 border-red-500/40" disabled={ps.paid === 0} onClick={() => updatePaid(c, 0)}>Ödenmedi</Button>
                            {ps.remaining > 0 && (
                              <>
                                <Input type="number" min={0} placeholder="Tahsilat ₺" className="h-7 w-28 text-xs" value={payInputs[c.id] || ""} onChange={e => setPayInputs({ ...payInputs, [c.id]: e.target.value })} />
                                <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => { const v = parseFloat(payInputs[c.id] || ""); if (v > 0) { updatePaid(c, Math.min(ps.total, ps.paid + v)); setPayInputs({ ...payInputs, [c.id]: "" }); } }}>+ Ekle</Button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    {c.notes && <p className="text-xs text-muted-foreground mt-0.5">📝 {c.notes}</p>}
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="PDF yazdır" onClick={() => handlePrint(c)}>
                      <Printer className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Düzenle" onClick={() => handleEdit(c)}>
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Sil" onClick={() => handleDelete(c.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </div>

                {/* Sale actions */}
                {!isSold && sellingId !== c.id && (
                  <Button size="sm" variant="outline" className="gap-1 text-green-500 border-green-500/40 hover:bg-green-500/10" onClick={() => { setSellingId(c.id); setShowForm(false); setSaleForm(emptySaleForm); }}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Satıldı İşaretle
                  </Button>
                )}
                {isSold && (
                  <Button size="sm" variant="ghost" className="gap-1 text-muted-foreground" onClick={() => handleUndoSale(c.id)}>
                    <Undo2 className="h-3.5 w-3.5" /> Satışı Geri Al
                  </Button>
                )}

                {/* Sale form */}
                {sellingId === c.id && !isSold && (
                  <Card className="border-green-500/30 animate-fade-in">
                    <CardContent className="p-3 space-y-3">
                      <p className="text-sm font-medium text-foreground">Satış Bilgileri</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">💰 Satış Fiyatı (₺) *</p>
                          <Input type="number" value={saleForm.sale_price} onChange={e => setSaleForm({ ...saleForm, sale_price: e.target.value })} min={0} />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">📅 Satış Tarihi</p>
                          <Input type="date" value={saleForm.sale_date} onChange={e => setSaleForm({ ...saleForm, sale_date: e.target.value })} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Input placeholder="Alan Müşteri Ad Soyad" value={saleForm.buyer_name} onChange={e => setSaleForm({ ...saleForm, buyer_name: e.target.value })} maxLength={80} />
                        <Input placeholder="Müşteri Telefonu" value={saleForm.buyer_phone} onChange={e => setSaleForm({ ...saleForm, buyer_phone: e.target.value })} maxLength={20} />
                      </div>
                      <Input placeholder="Müşteri Adresi" value={saleForm.buyer_address} onChange={e => setSaleForm({ ...saleForm, buyer_address: e.target.value })} maxLength={200} />
                      <PaymentMethodSelector
                        method={saleForm.payment_method}
                        installments={saleForm.installments}
                        onChange={(method, installments) => setSaleForm({ ...saleForm, payment_method: method, installments })}
                        fee={parseFloat(saleForm.sale_price) || 0}
                        paid={parseFloat(saleForm.paid_amount) || 0}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">💵 Peşin Alınan (₺)</p>
                          <div className="flex gap-1">
                            <Input type="number" min={0} value={saleForm.paid_amount} onChange={e => setSaleForm({ ...saleForm, paid_amount: e.target.value })} />
                            <Button type="button" size="sm" variant="outline" className="text-xs text-green-500 border-green-500/40" onClick={() => setSaleForm({ ...saleForm, paid_amount: String(saleTotal(c)) })}>Tamamı</Button>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">📆 Söz Verilen Ödeme Günü</p>
                          <Input type="date" value={saleForm.promised_payment_date} onChange={e => setSaleForm({ ...saleForm, promised_payment_date: e.target.value })} />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">🛡️ Müşteriye Garanti (ay)</p>
                          <Input type="number" min={0} value={saleForm.sale_warranty_months} onChange={e => setSaleForm({ ...saleForm, sale_warranty_months: e.target.value })} />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">🧾 Fatura / Fiş No</p>
                          <Input value={saleForm.invoice_no} onChange={e => setSaleForm({ ...saleForm, invoice_no: e.target.value })} maxLength={40} />
                        </div>
                      </div>
                      {(() => {
                        const total = saleTotal(c);
                        const rem = Math.max(0, total - (parseFloat(saleForm.paid_amount) || 0));
                        return total > 0 ? (
                          <p className={`text-xs font-semibold ${rem > 0 ? "text-amber-400" : "text-green-400"}`}>
                            Toplam: {total.toLocaleString("tr-TR")}₺ · {rem > 0 ? `Kalan borç: ${rem.toLocaleString("tr-TR")}₺` : "Tamamı ödendi ✓"}
                          </p>
                        ) : null;
                      })()}
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={() => { setSellingId(null); setSaleForm(emptySaleForm); }}>İptal</Button>
                        <Button size="sm" onClick={() => handleMarkSold(c.id)}>Satışı Onayla</Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ComputerSalesManager;
