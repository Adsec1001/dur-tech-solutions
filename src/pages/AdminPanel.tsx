import { useState, useEffect, useCallback } from "react";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { daysSince, uncollectedDays } from "@/lib/deliveryDays";
import AdminLogin from "@/components/AdminLogin";
import { computerRevenue, computerProfit } from "@/lib/computerTotals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Trash2, Check, ArrowRight, ChevronDown, ChevronUp,
  Clipboard, CalendarClock, CheckCircle2, XCircle, LogOut, Pencil, Save, X, Package, Wrench, Cctv,
  DollarSign, TrendingUp, AlertCircle, Banknote, TrendingDown, Receipt, Eye, EyeOff, Link2, Boxes, ShieldCheck, GripVertical, BellRing, Printer, Monitor
} from "lucide-react";
import { exportJobPdf } from "@/lib/jobPdf";
import ProductManager from "@/components/ProductManager";
import ComputerShowcaseManager from "@/components/ComputerShowcaseManager";
import ProductSalesManager from "@/components/ProductSalesManager";
import CameraJobManager from "@/components/CameraJobManager";
import ExpenseManager from "@/components/ExpenseManager";
import MonthlyProfitPanel from "@/components/MonthlyProfitPanel";
import MaterialsManager from "@/components/MaterialsManager";
import SecurityProductsManager from "@/components/SecurityProductsManager";
import AdminNotifications from "@/components/AdminNotifications";
import JobStepsEditor from "@/components/JobStepsEditor";
import RemindersManager from "@/components/RemindersManager";
import BackupManager from "@/components/BackupManager";
import ComputerSalesManager from "@/components/ComputerSalesManager";

import { ServiceJob, ServiceType, JobStatus, JobStep, Accessory, PaymentMethod } from "@/types/serviceJob";
import PaymentMethodSelector from "@/components/PaymentMethodSelector";
import { getJobs, addJob, updateJob, deleteJob, generateTrackingCode, formatPhone } from "@/lib/jobStorage";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AlarmClock } from "lucide-react";
import { formatSchedule, downloadAlarm } from "@/lib/scheduleUtils";

const SERVICE_LABELS: Record<ServiceType, string> = {
  remote: "Uzaktan Destek",
  freelance: "Freelance",
  device: "Cihaz Servisi",
};

const STATUS_LABELS: Record<JobStatus, string> = {
  pending: "Bekliyor",
  in_progress: "İşlemde",
  completed: "Tamamlandı",
  postponed: "Yarına Ertelendi",
};

const STATUS_COLORS: Record<JobStatus, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  in_progress: "bg-primary/20 text-primary border-primary/30",
  completed: "bg-green-500/20 text-green-400 border-green-500/30",
  postponed: "bg-orange-500/20 text-orange-400 border-orange-500/30",
};

const AdminPanel = () => {
  const { loading: authLoading, isAdmin: authenticated, email: authEmail, signOut } = useAdminAuth();
  const [jobs, setJobs] = useState<ServiceJob[]>([]);
  const [cameraJobsForDashboard, setCameraJobsForDashboard] = useState<any[]>([]);
  const [productsForDashboard, setProductsForDashboard] = useState<any[]>([]);
  
  const [showForm, setShowForm] = useState(false);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ServiceJob>>({});
  const [editAccessories, setEditAccessories] = useState<Accessory[]>([]);
  const [newEditAccessory, setNewEditAccessory] = useState("");
  const [newStepText, setNewStepText] = useState<Record<string, string>>({});
  const [editingStep, setEditingStep] = useState<{ jobId: string; stepId: string } | null>(null);
  const [editStepText, setEditStepText] = useState("");
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<JobStatus | "all">("all");
  const [monthFilter, setMonthFilter] = useState<string>("all"); // "all" | "YYYY-MM"
  const [activeTab, setActiveTab] = useState<"jobs" | "products" | "camera" | "security" | "materials" | "expenses" | "reminders" | "backup" | "computers" | "showcase">("jobs");
  const [expensesForDashboard, setExpensesForDashboard] = useState<any[]>([]);
  const [productSalesForDashboard, setProductSalesForDashboard] = useState<any[]>([]);
  const [computerSalesForDashboard, setComputerSalesForDashboard] = useState<any[]>([]);
  const [hideAmounts, setHideAmounts] = useState<boolean>(() => sessionStorage.getItem("db_hide_amounts") === "1");
  const { toast } = useToast();

  const fmt = (n: number) => hideAmounts ? "•••" : `${(n || 0).toLocaleString("tr-TR")}₺`;
  const toggleHide = () => {
    setHideAmounts(prev => {
      const next = !prev;
      sessionStorage.setItem("db_hide_amounts", next ? "1" : "0");
      return next;
    });
  };

  const [form, setForm] = useState({
    customerName: "",
    customerSurname: "",
    customerPhone: "",
    serviceType: "device" as ServiceType,
    deviceName: "",
    fee: "",
    notes: "",
    rustdeskId: "",
    paidAmount: "",
    promisedPaymentDate: "",
    materialCost: "",
    paymentMethod: "nakit" as PaymentMethod,
    installments: 1,
    scheduledAt: "",
  });
  const [accessories, setAccessories] = useState<Accessory[]>([]);
  const [newAccessory, setNewAccessory] = useState("");
  const [dragJobId, setDragJobId] = useState<string | null>(null);
  const [dragOverJobId, setDragOverJobId] = useState<string | null>(null);

  const refreshJobs = useCallback(async () => {
    const data = await getJobs();
    setJobs(data);
    const { data: camData } = await (supabase as any).from("camera_jobs").select("*");
    if (camData) setCameraJobsForDashboard(camData);
    const { data: prodData } = await (supabase as any).from("products").select("*").eq("is_active", true);
    if (prodData) setProductsForDashboard(prodData);
    const { data: expData } = await (supabase as any).from("expenses").select("*");
    if (expData) setExpensesForDashboard(expData);
    const { data: salesData } = await (supabase as any).from("product_sales").select("*");
    if (salesData) setProductSalesForDashboard(salesData);
    const { data: pcData } = await (supabase as any).from("computer_sales").select("status, sale_price, purchase_price, peripherals");
    if (pcData) setComputerSalesForDashboard(pcData);
    return data;
  }, []);

  useEffect(() => {
    if (authenticated) {
      refreshJobs().then(async (jobList) => {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        let needsUpdate = false;
        const updated = jobList.map((j) => {
          if (j.status === "postponed" && j.postponedTo) {
            const postponedTime = new Date(j.postponedTo).getTime();
            if (postponedTime <= todayStart) {
              needsUpdate = true;
              return { ...j, status: "pending" as JobStatus, postponedTo: undefined };
            }
          }
          return j;
        });
        if (needsUpdate) {
          for (const job of updated) {
            await updateJob(job);
          }
          setJobs(updated);
        }
      });
    }
  }, [authenticated, refreshJobs]);

  useEffect(() => {
    if (!authenticated) return;
    const handler = async (e: Event) => {
      const detail = (e as CustomEvent).detail as { category: "service" | "camera"; id: string };
      if (!detail?.id) return;
      if (detail.category === "service") {
        setActiveTab("jobs");
        setFilter("all");
        const list = await refreshJobs();
        const target = list.find((j) => j.id === detail.id);
        if (target) {
          startEditing(target);
          setTimeout(() => {
            const el = document.getElementById(`job-${detail.id}`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 150);
        }
      } else {
        setActiveTab("camera");
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("camera:edit-job", { detail: { id: detail.id } }));
        }, 200);
      }
    };
    window.addEventListener("admin:edit-job", handler as EventListener);
    return () => window.removeEventListener("admin:edit-job", handler as EventListener);
  }, [authenticated, refreshJobs]);

  const handleAddJob = async () => {
    if (!form.customerName.trim() || !form.customerSurname.trim()) {
      toast({ title: "Ad ve soyad zorunludur", variant: "destructive" });
      return;
    }
    const phoneDigits = form.customerPhone.replace(/\D/g, "");
    if (phoneDigits.length > 0 && phoneDigits.length !== 11) {
      toast({ title: "Telefon numarası 11 haneli olmalıdır", variant: "destructive" });
      return;
    }
    const job: ServiceJob = {
      id: crypto.randomUUID(),
      trackingCode: generateTrackingCode(),
      customerName: form.customerName.trim(),
      customerSurname: form.customerSurname.trim(),
      customerPhone: phoneDigits,
      serviceType: form.serviceType,
      deviceName: form.deviceName.trim(),
      accessories: accessories,
      fee: parseFloat(form.fee) || 0,
      notes: form.notes.trim(),
      status: "pending",
      steps: [],
      completionNotes: "",
      createdAt: new Date().toISOString(),
      rustdeskId: form.serviceType === "remote" ? form.rustdeskId.trim() : undefined,
      paidAmount: parseFloat(form.paidAmount) || 0,
      promisedPaymentDate: form.promisedPaymentDate || undefined,
      materialCost: parseFloat(form.materialCost) || 0,
      paymentMethod: form.paymentMethod,
      installments: form.installments,
      scheduledAt: form.scheduledAt || undefined,
    };
    await addJob(job);
    await refreshJobs();
    setForm({ customerName: "", customerSurname: "", customerPhone: "", serviceType: "device", deviceName: "", fee: "", notes: "", rustdeskId: "", paidAmount: "", promisedPaymentDate: "", materialCost: "", paymentMethod: "nakit", installments: 1, scheduledAt: "" });
    setAccessories([]);
    setShowForm(false);
    toast({ title: `İş eklendi! Takip Kodu: ${job.trackingCode}` });
  };

  const handleAddAccessory = () => {
    if (!newAccessory.trim()) return;
    setAccessories([...accessories, { id: crypto.randomUUID(), name: newAccessory.trim() }]);
    setNewAccessory("");
  };

  const money = (n: number) => `${(n || 0).toLocaleString("tr-TR")}₺`;

  const handlePrintJob = async (job: ServiceJob) => {
    const fee = job.fee || 0;
    const paid = job.paidAmount || 0;
    const remaining = Math.max(fee - paid, 0);
    const paymentBadge = fee <= 0 ? "Ücret belirtilmedi" : paid >= fee ? "ÖDENDİ" : paid > 0 ? "KISMİ ÖDEME" : "ÖDENMEDİ";

    const payFields = [
      { label: "İşlem Ücreti", value: fee > 0 ? money(fee) : "Belirtilmedi" },
      { label: "Ödenen Tutar", value: money(paid) },
      { label: "Kalan Borç", value: remaining > 0 ? money(remaining) : "Yok" },
      { label: "Ödeme Durumu", value: paymentBadge },
    ];
    if (job.paymentMethod) {
      payFields.push({
        label: "Ödeme Yöntemi",
        value: job.paymentMethod === "nakit" ? "Nakit" : job.paymentMethod === "kart" ? "Kredi/Banka Kartı" : `Taksit (${job.installments || 1})`,
      });
    }
    if (fee > 0 && (job.paymentMethod === "kart" || job.paymentMethod === "taksit")) {
      payFields.push({ label: "KDV Dahil Toplam (%20)", value: money(+(fee * 1.2).toFixed(2)) });
    }
    if (job.readyAt) payFields.push({ label: "Cihaz Hazır Olma Tarihi", value: new Date(job.readyAt).toLocaleDateString("tr-TR") });
    if (job.lastCustomerNotifiedAt) payFields.push({ label: "Müşteriye Son Bildirim", value: new Date(job.lastCustomerNotifiedAt).toLocaleDateString("tr-TR") });
    if (job.collectedAt) payFields.push({ label: "Teslim Alınma Tarihi", value: new Date(job.collectedAt).toLocaleDateString("tr-TR") });
    else if (job.readyAt) payFields.push({ label: "Teslim Alınmama Süresi", value: `${uncollectedDays(job.readyAt)} gün` });
    if (job.promisedPaymentDate && remaining > 0) {
      payFields.push({ label: "Söz Verilen Ödeme Günü", value: new Date(job.promisedPaymentDate).toLocaleDateString("tr-TR") });
    }

    await exportJobPdf({
      docTitle: "Teknik Servis İş Formu",
      headerCode: job.trackingCode,
      statusLabel: STATUS_LABELS[job.status],
      paymentBadge,
      fileName: `Servis_${job.trackingCode}_${job.customerName}_${job.customerSurname}`,
      sections: [
        {
          heading: "Müşteri Bilgileri",
          fields: [
            { label: "Ad Soyad", value: `${job.customerName} ${job.customerSurname}` },
            { label: "Telefon", value: job.customerPhone ? formatPhone(job.customerPhone) : "-" },
          ],
        },
        {
          heading: "İş Bilgileri",
          fields: [
            { label: "Hizmet Türü", value: SERVICE_LABELS[job.serviceType] },
            { label: "Durum", value: STATUS_LABELS[job.status] },
            ...(job.deviceName ? [{ label: "Cihaz", value: job.deviceName }] : []),
            ...(job.rustdeskId ? [{ label: "RustDesk ID", value: job.rustdeskId }] : []),
            { label: "Kayıt Tarihi", value: new Date(job.createdAt).toLocaleString("tr-TR") },
            ...(job.scheduledAt ? [{ label: "Yapılacak Gün", value: formatSchedule(job.scheduledAt) }] : []),
            ...(job.postponedTo ? [{ label: "Ertelendi", value: formatSchedule(job.postponedTo) }] : []),
            ...(job.completedAt ? [{ label: "Tamamlanma", value: new Date(job.completedAt).toLocaleString("tr-TR") }] : []),
          ],
        },
        ...(job.accessories && job.accessories.length
          ? [{ heading: "Teslim Alınan Aksesuarlar", list: job.accessories.map((a) => ({ text: a.name, done: true })) }]
          : []),
        ...(job.notes ? [{ heading: "İşlem Notu", text: job.notes }] : []),
        ...(job.steps && job.steps.length
          ? [{ heading: "İşlem Adımları", list: job.steps.map((s) => ({ text: s.description, done: s.completed })) }]
          : []),
        ...(job.completionNotes ? [{ heading: "Yapılan İşlem", text: job.completionNotes }] : []),
        { heading: "Ödeme Bilgileri", fields: payFields },
      ],
    });
    toast({ title: "PDF oluşturuldu" });
  };

  const startEditing = (job: ServiceJob) => {
    setEditingJob(job.id);
    setEditForm({
      customerName: job.customerName,
      customerSurname: job.customerSurname,
      customerPhone: job.customerPhone,
      serviceType: job.serviceType,
      deviceName: job.deviceName,
      fee: job.fee,
      notes: job.notes,
      completionNotes: job.completionNotes,
      status: job.status,
      rustdeskId: job.rustdeskId,
      paidAmount: job.paidAmount,
      promisedPaymentDate: job.promisedPaymentDate ? job.promisedPaymentDate.slice(0, 10) : "",
      readyAt: job.readyAt?.slice(0, 10) || "",
      lastCustomerNotifiedAt: job.lastCustomerNotifiedAt?.slice(0, 10) || "",
      collectedAt: job.collectedAt?.slice(0, 10) || "",
      materialCost: job.materialCost ?? 0,
      paymentMethod: job.paymentMethod || "nakit",
      installments: job.installments || 1,
      scheduledAt: job.scheduledAt ? job.scheduledAt.slice(0, 16) : "",
    } as any);
    setEditAccessories([...job.accessories]);
    setNewEditAccessory("");
    setExpandedJob(job.id);
  };

  const cancelEditing = () => {
    setEditingJob(null);
    setEditForm({});
    setEditAccessories([]);
  };

  const handleSaveEdit = async (job: ServiceJob) => {
    if (!editForm.customerName?.trim() || !editForm.customerSurname?.trim()) {
      toast({ title: "Ad ve soyad zorunludur", variant: "destructive" });
      return;
    }
    const phoneDigits = (editForm.customerPhone || "").replace(/\D/g, "");
    if (phoneDigits.length > 0 && phoneDigits.length !== 11) {
      toast({ title: "Telefon numarası 11 haneli olmalıdır", variant: "destructive" });
      return;
    }
    const updated: ServiceJob = {
      ...job,
      customerName: editForm.customerName?.trim() || job.customerName,
      customerSurname: editForm.customerSurname?.trim() || job.customerSurname,
      customerPhone: phoneDigits,
      serviceType: (editForm.serviceType as ServiceType) || job.serviceType,
      deviceName: editForm.deviceName?.trim() || "",
      accessories: editAccessories,
      fee: Number(editForm.fee) || 0,
      notes: editForm.notes?.trim() || "",
      completionNotes: editForm.completionNotes?.trim() || "",
      status: (editForm.status as JobStatus) || job.status,
      rustdeskId: (editForm as any).rustdeskId?.trim() || undefined,
      paidAmount: Number((editForm as any).paidAmount) || 0,
      promisedPaymentDate: (editForm as any).promisedPaymentDate || undefined,
      readyAt: (editForm as any).readyAt || undefined,
      lastCustomerNotifiedAt: (editForm as any).lastCustomerNotifiedAt || undefined,
      collectedAt: (editForm as any).collectedAt || undefined,
      materialCost: Number((editForm as any).materialCost) || 0,
      paymentMethod: ((editForm as any).paymentMethod as PaymentMethod) || job.paymentMethod || "nakit",
      installments: Number((editForm as any).installments) || 1,
      scheduledAt: (editForm as any).scheduledAt ? new Date((editForm as any).scheduledAt).toISOString() : undefined,
    };
    if (editForm.status === "postponed" && job.status !== "postponed") {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      updated.postponedTo = tomorrow.toISOString();
    }
    if (editForm.status !== "postponed") {
      updated.postponedTo = undefined;
    }
    if (editForm.status === "completed" && job.status !== "completed") {
      updated.completedAt = new Date().toISOString();
    }
    await updateJob(updated);
    await refreshJobs();
    setEditingJob(null);
    setEditForm({});
    toast({ title: "Değişiklikler kaydedildi!" });
  };

  const handleAddEditAccessory = () => {
    if (!newEditAccessory.trim()) return;
    setEditAccessories([...editAccessories, { id: crypto.randomUUID(), name: newEditAccessory.trim() }]);
    setNewEditAccessory("");
  };

  const handleStatusChange = async (job: ServiceJob, status: JobStatus) => {
    const updated = { ...job, status };
    if (status === "postponed") {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      updated.postponedTo = tomorrow.toISOString();
    }
    if (status === "completed") {
      updated.completedAt = new Date().toISOString();
      updated.completionNotes = completionNotes[job.id] || "";
    }
    await updateJob(updated);
    await refreshJobs();
  };

  const handleAddStep = async (job: ServiceJob) => {
    const text = newStepText[job.id]?.trim();
    if (!text) return;
    const step: JobStep = {
      id: crypto.randomUUID(),
      description: text,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const updated = { ...job, steps: [...job.steps, step] };
    await updateJob(updated);
    await refreshJobs();
    setNewStepText({ ...newStepText, [job.id]: "" });
  };

  const toggleStep = async (job: ServiceJob, stepId: string) => {
    const updated = {
      ...job,
      steps: job.steps.map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed, completedAt: !s.completed ? new Date().toISOString() : undefined } : s
      ),
    };
    await updateJob(updated);
    await refreshJobs();
  };

  const startEditStep = (job: ServiceJob, step: JobStep) => {
    setEditingStep({ jobId: job.id, stepId: step.id });
    setEditStepText(step.description);
  };

  const cancelEditStep = () => {
    setEditingStep(null);
    setEditStepText("");
  };

  const saveEditStep = async (job: ServiceJob, stepId: string) => {
    const text = editStepText.trim();
    if (!text) return;
    const updated = {
      ...job,
      steps: job.steps.map((s) => (s.id === stepId ? { ...s, description: text } : s)),
    };
    await updateJob(updated);
    await refreshJobs();
    cancelEditStep();
  };

  const deleteStep = async (job: ServiceJob, stepId: string) => {
    const updated = { ...job, steps: job.steps.filter((s) => s.id !== stepId) };
    await updateJob(updated);
    await refreshJobs();
  };

  const saveSteps = async (job: ServiceJob, steps: JobStep[]) => {
    await updateJob({ ...job, steps });
    await refreshJobs();
  };

  const handleMarkPaid = async (job: ServiceJob) => {
    const updated = { ...job, paidAmount: job.fee };
    await updateJob(updated);
    await refreshJobs();
    toast({ title: "Ödeme tamamlandı olarak işaretlendi!" });
  };

  const handleDelete = async (id: string) => {
    await deleteJob(id);
    await refreshJobs();
    if (editingJob === id) cancelEditing();
    toast({ title: "İş silindi" });
  };

  // ---- Drag & drop ordering (persisted) ----
  const persistOrder = async (ordered: ServiceJob[]) => {
    const withOrder = ordered.map((j, i) => ({ ...j, sortOrder: i }));
    setJobs(withOrder);
    await Promise.all(
      withOrder.map((j) =>
        (supabase as any).from("service_jobs").update({ sort_order: j.sortOrder }).eq("id", j.id)
      )
    );
  };

  const handleJobDrop = async (targetId: string) => {
    const sourceId = dragJobId;
    setDragJobId(null);
    setDragOverJobId(null);
    if (!sourceId || sourceId === targetId) return;
    const ordered = [...jobs];
    const from = ordered.findIndex((j) => j.id === sourceId);
    const to = ordered.findIndex((j) => j.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    await persistOrder(ordered);
    toast({ title: "Sıralama kaydedildi" });
  };

  const monthFiltered = monthFilter === "all"
    ? jobs
    : jobs.filter((j) => {
        if (!j.createdAt) return false;
        const d = new Date(j.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return key === monthFilter;
      });
  const filtered = filter === "all" ? monthFiltered : monthFiltered.filter((j) => j.status === filter);

  // Available months from jobs (desc)
  const availableMonths = Array.from(new Set(jobs.map(j => {
    const d = new Date(j.createdAt);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }))).sort().reverse();
  const MONTH_NAMES = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  const formatMonth = (key: string) => {
    const [y, m] = key.split("-");
    return `${MONTH_NAMES[parseInt(m, 10) - 1]} ${y}`;
  };

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!authenticated) return <AdminLogin signedInEmail={authEmail} onSignOut={signOut} />;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-primary">Admin Paneli</h1>
            <p className="text-sm text-muted-foreground">İş takibi ve ürün yönetimi</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={signOut}
          >
            <LogOut className="h-4 w-4" />
          </Button>
          <AdminNotifications />
        </div>


        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("jobs")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "jobs"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Wrench className="h-4 w-4" /> Teknik Servis
          </button>
          <button
            onClick={() => setActiveTab("camera")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "camera"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Cctv className="h-4 w-4" /> Kamera İşleri
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "products"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Package className="h-4 w-4" /> Ürünler
          </button>
          <button
            onClick={() => setActiveTab("showcase")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "showcase"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Monitor className="h-4 w-4" /> Bilgisayarlar
          </button>
          <button
            onClick={() => setActiveTab("computers")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "computers"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Monitor className="h-4 w-4" /> Bilgisayar Satışları
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "security"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <ShieldCheck className="h-4 w-4" /> Güvenlik Fiyat Listesi
          </button>
          <button
            onClick={() => setActiveTab("materials")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "materials"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Boxes className="h-4 w-4" /> Malzeme Takibi
          </button>
          <button
            onClick={() => setActiveTab("expenses")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "expenses"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <Receipt className="h-4 w-4" /> Giderler
            <span className="ml-1 text-[10px] opacity-70">/ Kâr</span>
          </button>
          <button
            onClick={() => setActiveTab("reminders")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "reminders"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            <BellRing className="h-4 w-4" /> Hatırlatmalar
          </button>
          <button
            onClick={() => setActiveTab("backup")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              activeTab === "backup"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            Yedekleme
          </button>
        </div>


        {activeTab === "products" && (
          <div className="space-y-8">
            <ProductManager />
            <ProductSalesManager />
          </div>
        )}
        {activeTab === "camera" && <CameraJobManager />}
        {activeTab === "computers" && <ComputerSalesManager />}
        {activeTab === "showcase" && <ComputerShowcaseManager />}
        {activeTab === "security" && <SecurityProductsManager />}
        {activeTab === "materials" && <MaterialsManager />}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            <MonthlyProfitPanel />
            <ExpenseManager />
          </div>
        )}
        {activeTab === "reminders" && <RemindersManager />}
        {activeTab === "backup" && <BackupManager />}



        {/* General Revenue Summary + Service Dashboard - only on jobs tab */}
        {activeTab === "jobs" && (() => {
          const svcTotal = jobs.reduce((s, j) => s + j.fee, 0);
          const svcPaid = jobs.reduce((s, j) => s + j.paidAmount, 0);
          const svcRemaining = svcTotal - svcPaid;
          const unpaidCount = jobs.filter(j => j.fee > 0 && j.paidAmount < j.fee).length;

          const camTotal = cameraJobsForDashboard.reduce((s: number, j: any) => s + (j.fee || 0), 0);
          const camPaid = cameraJobsForDashboard.reduce((s: number, j: any) => s + (j.paid_amount || 0), 0);

          const totalExpenses = expensesForDashboard.reduce((s: number, e: any) => s + (e.amount || 0), 0);

          const svcMaterial = jobs.reduce((s, j) => s + (j.materialCost || 0), 0);
          const camMaterial = cameraJobsForDashboard.reduce((s: number, j: any) => s + (Number(j.material_cost) || 0), 0);
          const totalMaterial = svcMaterial + camMaterial;

          const productSalesTotal = productSalesForDashboard.reduce((s: number, x: any) => s + (Number(x.sale_price) || 0), 0);

          const grandTotal = svcTotal + camTotal;
          const grandPaid = svcPaid + camPaid;
          const grandRemaining = grandTotal - grandPaid;
          const netProfit = grandPaid - totalExpenses - totalMaterial;
          const soldPcs = computerSalesForDashboard.filter((c: any) => c.status === "satildi");
          const pcRevenue = soldPcs.reduce((s: number, c: any) => s + computerRevenue(c), 0);
          const pcProfit = soldPcs.reduce((s: number, c: any) => s + computerProfit(c), 0);
          // Toplam Kâr: servis net + kamera net + ürün satışları + bilgisayar net kârı - genel giderler
          const totalProfit = (svcPaid - svcMaterial) + (camPaid - camMaterial) + productSalesTotal + pcProfit - totalExpenses;

          return (
            <>
              {/* Genel Gelir Özeti */}
              <Card className="mb-4 border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      <span className="text-sm font-semibold text-foreground">Genel Gelir Özeti</span>
                    </div>
                    <Button size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={toggleHide}>
                      {hideAmounts ? <><Eye className="h-3.5 w-3.5" /> Göster</> : <><EyeOff className="h-3.5 w-3.5" /> Gizle</>}
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Toplam Gelir</p>
                      <p className="text-xl font-bold text-foreground">{fmt(grandTotal)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Tahsil Edilen</p>
                      <p className="text-xl font-bold text-green-400">{fmt(grandPaid)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Bekleyen</p>
                      <p className="text-xl font-bold text-red-400">{fmt(grandRemaining)}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3 border-t border-border/50 pt-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Toplam Giderler</p>
                      <p className="text-xl font-bold text-red-400">{fmt(totalExpenses)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Malzeme Gideri</p>
                      <p className="text-xl font-bold text-orange-400">{fmt(totalMaterial)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Net Kâr</p>
                      <p className={`text-xl font-bold ${netProfit >= 0 ? "text-green-400" : "text-red-400"}`}>{fmt(netProfit)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">Toplam Kâr</p>
                      <p className={`text-xl font-bold ${totalProfit >= 0 ? "text-green-400" : "text-red-400"}`}>{fmt(totalProfit)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground border-t border-border/50 pt-2">
                    <div className="flex items-center gap-1.5">
                      <Wrench className="h-3.5 w-3.5 text-primary" />
                      <span>Servis: <strong className="text-foreground">{fmt(svcTotal)}</strong></span>
                      <span className="text-green-400">(+{fmt(svcPaid)})</span>
                      {svcRemaining > 0 && <span className="text-red-400">(-{fmt(svcRemaining)})</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Cctv className="h-3.5 w-3.5 text-primary" />
                      <span>Kamera: <strong className="text-foreground">{fmt(camTotal)}</strong></span>
                      <span className="text-green-400">(+{fmt(camPaid)})</span>
                      {camTotal - camPaid > 0 && <span className="text-red-400">(-{fmt(camTotal - camPaid)})</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-primary" />
                      <span>Ürün Satış: <strong className="text-foreground">{fmt(productSalesTotal)}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                      <span>Bilgisayar: <strong className="text-foreground">{fmt(pcRevenue)}</strong></span>
                      <span className={pcProfit >= 0 ? "text-green-400" : "text-red-400"}>(Net {fmt(pcProfit)})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <TrendingDown className="h-3.5 w-3.5 text-red-400" />
                      <span>Giderler: <strong className="text-red-400">{fmt(totalExpenses)}</strong></span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Servis İşleri Özeti */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <Card className="border-border/50">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      <span className="text-[11px] text-muted-foreground font-medium">Servis Geliri</span>
                    </div>
                    <p className="text-lg font-bold text-foreground">{fmt(svcTotal)}</p>
                  </CardContent>
                </Card>
                <Card className="border-green-500/30">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Banknote className="h-4 w-4 text-green-400" />
                      <span className="text-[11px] text-muted-foreground font-medium">Tahsil Edilen</span>
                    </div>
                    <p className="text-lg font-bold text-green-400">{fmt(svcPaid)}</p>
                  </CardContent>
                </Card>
                <Card className="border-red-500/30">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="h-4 w-4 text-red-400" />
                      <span className="text-[11px] text-muted-foreground font-medium">Bekleyen</span>
                    </div>
                    <p className="text-lg font-bold text-red-400">{fmt(svcRemaining)}</p>
                  </CardContent>
                </Card>
                <Card className="border-orange-500/30">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="h-4 w-4 text-orange-400" />
                      <span className="text-[11px] text-muted-foreground font-medium">Ödenmemiş İş</span>
                    </div>
                    <p className="text-lg font-bold text-orange-400">{unpaidCount} adet</p>
                  </CardContent>
                </Card>
              </div>
            </>
          );
        })()}

        {activeTab === "jobs" && (
        <>
        <div className="flex items-center justify-between mb-4">
          <div />
          <Button size="sm" onClick={() => setShowForm(!showForm)} className="gap-1">
            <Plus className="h-4 w-4" /> Yeni İş
          </Button>
        </div>

        {/* Add Job Form */}
        {showForm && (
          <Card className="mb-6 border-primary/30 animate-fade-in">
            <CardHeader><CardTitle className="text-lg">Yeni İş Ekle</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Ad *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} maxLength={50} />
                <Input placeholder="Soyad *" value={form.customerSurname} onChange={(e) => setForm({ ...form, customerSurname: e.target.value })} maxLength={50} />
              </div>
              <Input
                placeholder="Telefon Numarası (05XX XXX XX XX)"
                value={form.customerPhone}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 11);
                  setForm({ ...form, customerPhone: val });
                }}
                maxLength={11}
                inputMode="numeric"
              />

              <div>
                <p className="text-sm text-muted-foreground mb-2">Hizmet Türü</p>
                <div className="flex gap-2 flex-wrap">
                  {(["remote", "freelance", "device"] as ServiceType[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setForm({ ...form, serviceType: t })}
                      className={`px-3 py-2 rounded-lg border text-sm transition-all ${
                        form.serviceType === t
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40"
                      }`}
                    >
                      {SERVICE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              {form.serviceType === "remote" && (
                <Input placeholder="RustDesk ID" value={form.rustdeskId} onChange={(e) => setForm({ ...form, rustdeskId: e.target.value })} maxLength={50} />
              )}

              {form.serviceType === "device" && (
                <>
                  <Input placeholder="Cihaz Adı / Modeli" value={form.deviceName} onChange={(e) => setForm({ ...form, deviceName: e.target.value })} maxLength={100} />
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Aksesuarlar</p>
                    <div className="flex gap-2 mb-2">
                      <Input placeholder="Aksesuar ekle (örn: Şarj kablosu)" value={newAccessory} onChange={(e) => setNewAccessory(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddAccessory()} maxLength={50} />
                      <Button size="sm" variant="outline" onClick={handleAddAccessory}><Plus className="h-4 w-4" /></Button>
                    </div>
                    {accessories.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {accessories.map((a) => (
                          <Badge key={a.id} variant="secondary" className="gap-1">
                            {a.name}
                            <XCircle className="h-3 w-3 cursor-pointer" onClick={() => setAccessories(accessories.filter((x) => x.id !== a.id))} />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Ücret (₺)" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} min={0} />
                <Input type="number" placeholder="Ödenen Tutar (₺)" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} min={0} />
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant={parseFloat(form.paidAmount || "0") >= parseFloat(form.fee || "0") && parseFloat(form.fee || "0") > 0 ? "default" : "outline"} className="flex-1" onClick={() => setForm({ ...form, paidAmount: form.fee || "0" })}>
                  ✓ Ödendi
                </Button>
                <Button type="button" size="sm" variant={parseFloat(form.paidAmount || "0") === 0 ? "default" : "outline"} className="flex-1" onClick={() => setForm({ ...form, paidAmount: "0" })}>
                  ✗ Ödenmedi
                </Button>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">🧰 Malzeme Gideri (₺)</p>
                <Input type="number" placeholder="Bu iş için kullanılan malzemenin maliyeti" value={form.materialCost} onChange={(e) => setForm({ ...form, materialCost: e.target.value })} min={0} />
              </div>
              <PaymentMethodSelector
                method={form.paymentMethod}
                installments={form.installments}
                onChange={(method, installments) => setForm({ ...form, paymentMethod: method, installments })}
                fee={parseFloat(form.fee) || 0}
                paid={parseFloat(form.paidAmount) || 0}
              />
              <div>
                <p className="text-xs text-muted-foreground mb-1">📅 Söz Verilen Ödeme Tarihi</p>
                <Input type="date" value={form.promisedPaymentDate} onChange={(e) => setForm({ ...form, promisedPaymentDate: e.target.value })} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">🗓️ Yapılacak Gün & Saat</p>
                <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
              </div>
              <Textarea placeholder="Notlar (opsiyonel)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={500} rows={2} />

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowForm(false)}>İptal</Button>
                <Button onClick={handleAddJob}>Kaydet</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="text-xs text-muted-foreground">Ay:</span>
          <button
            onClick={() => setMonthFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              monthFilter === "all" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            Tüm Aylar
          </button>
          {availableMonths.map((mk) => (
            <button
              key={mk}
              onClick={() => setMonthFilter(mk)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                monthFilter === mk ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              {formatMonth(mk)}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap mb-4">
          {(["all", "pending", "in_progress", "completed", "postponed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                filter === s ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              {s === "all" ? "Tümü" : STATUS_LABELS[s]} ({s === "all" ? monthFiltered.length : monthFiltered.filter((j) => j.status === s).length})
            </button>
          ))}
        </div>

        {/* Job List */}
        <div className="space-y-4">
          {filtered.length === 0 && (
            <p className="text-center text-muted-foreground py-12">Henüz iş kaydı yok</p>
          )}
          {filtered.map((job) => {
            const isExpanded = expandedJob === job.id;
            const isEditing = editingJob === job.id;
            return (
              <Card
                id={`job-${job.id}`}
                key={job.id}
                onDragOver={(e) => { if (!dragJobId) return; e.preventDefault(); if (dragOverJobId !== job.id) setDragOverJobId(job.id); }}
                onDrop={(e) => { if (!dragJobId) return; e.preventDefault(); handleJobDrop(job.id); }}
                className={`border-border/50 transition-all ${job.status === "postponed" ? "border-orange-500/30" : ""} ${dragJobId === job.id ? "opacity-50" : ""} ${dragOverJobId === job.id && dragJobId && dragJobId !== job.id ? "ring-2 ring-primary" : ""}`}
              >
                <CardContent className="p-4 md:p-5">
                  {/* Summary row */}
                  <div className="flex items-start justify-between gap-3">
                    <span
                      draggable={!isEditing}
                      onDragStart={() => setDragJobId(job.id)}
                      onDragEnd={() => { setDragJobId(null); setDragOverJobId(null); }}
                      title="Sıralamak için bu simgeden sürükleyin"
                      className="mt-1 shrink-0 cursor-grab active:cursor-grabbing rounded p-1 -m-1 text-muted-foreground/60 hover:text-primary hover:bg-muted/60"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>

                    <div className="flex-1 min-w-0" onClick={() => { if (!isEditing) setExpandedJob(isExpanded ? null : job.id); }} style={{ cursor: isEditing ? "default" : "pointer" }}>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-semibold text-foreground">{job.customerName} {job.customerSurname}</span>
                        <Badge className={STATUS_COLORS[job.status]}>{STATUS_LABELS[job.status]}</Badge>
                        {job.status === "postponed" && (
                          <span className="text-xs text-orange-400 font-medium">📌 Yarın yapılacak</span>
                        )}
                      </div>
                      {job.customerPhone && (
                        <a href={`tel:${job.customerPhone}`} onClick={e => e.stopPropagation()} className="text-xs text-muted-foreground mb-1 inline-flex items-center gap-1 hover:text-primary transition-colors">📞 {formatPhone(job.customerPhone)}</a>
                      )}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span>{SERVICE_LABELS[job.serviceType]}</span>
                        {job.deviceName && <span>• {job.deviceName}</span>}
                        <span>• {job.fee > 0 ? fmt(job.fee) : "Ücret belirtilmedi"}</span>
                      </div>
                      {job.fee > 0 && (
                        <div className="mt-1">
                          {job.paidAmount >= job.fee ? (
                            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[11px]">✓ Ödendi</Badge>
                          ) : job.paidAmount > 0 ? (
                            <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-[11px]">
                              Kısmi ödeme: {fmt(job.paidAmount)} — Kalan: {fmt(job.fee - job.paidAmount)}
                            </Badge>
                          ) : (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[11px]">Ödenmedi — {fmt(job.fee)}</Badge>
                          )}
                        </div>
                      )}
                      {job.promisedPaymentDate && job.paidAmount < job.fee && (
                        <div className="mt-1">
                          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[11px]">
                            📅 Söz verilen ödeme: {new Date(job.promisedPaymentDate).toLocaleDateString("tr-TR")}
                          </Badge>
                        </div>
                      )}
                      {(job.readyAt || job.collectedAt) && (() => {
                        const wait = uncollectedDays(job.readyAt, job.collectedAt);
                        const since = daysSince(job.lastCustomerNotifiedAt);
                        return (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {job.readyAt && <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[11px]">✅ Hazır: {new Date(job.readyAt).toLocaleDateString("tr-TR")}</Badge>}
                            {job.lastCustomerNotifiedAt && <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[11px]">📞 Son bildirim: {new Date(job.lastCustomerNotifiedAt).toLocaleDateString("tr-TR")} ({since} gün önce)</Badge>}
                            {job.collectedAt
                              ? <Badge className="bg-primary/20 text-primary border-primary/30 text-[11px]">📦 Teslim alındı: {new Date(job.collectedAt).toLocaleDateString("tr-TR")}</Badge>
                              : wait !== null && <Badge className={`text-[11px] ${wait >= 7 ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-amber-500/20 text-amber-400 border-amber-500/30"}`}>⏱️ {wait} gündür teslim alınmadı</Badge>}
                          </div>
                        );
                      })()}
                      {job.scheduledAt && (
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-[11px]">
                            🗓️ Yapılacak: {formatSchedule(job.scheduledAt)}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[11px] gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadAlarm(
                                job.scheduledAt!,
                                `İş: ${job.customerName} ${job.customerSurname}`,
                                `${job.deviceName || ""} ${job.notes || ""}`.trim(),
                              );
                            }}
                          >
                            <AlarmClock className="h-3 w-3" /> Alarm kur
                          </Button>
                        </div>
                      )}
                      {job.status === "postponed" && job.postponedTo && (
                        <div className="mt-1">
                          <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-[11px]">
                            ⏰ Ertelendi: {formatSchedule(job.postponedTo)}
                          </Badge>
                        </div>
                      )}
                      {(job.fee > 0 || (job.materialCost || 0) > 0) && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {(job.materialCost || 0) > 0 && (
                            <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-[11px]">
                              🧰 Malzeme: {fmt(job.materialCost || 0)}
                            </Badge>
                          )}
                          {job.fee > 0 && (
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[11px]">
                              💵 Net Kazanç: {fmt(job.fee - (job.materialCost || 0))}
                            </Badge>
                          )}
                          {job.fee > 0 && (job.paymentMethod === "kart" || job.paymentMethod === "taksit") && (
                            <Badge className="bg-primary/20 text-primary border-primary/30 text-[11px]">
                              {job.paymentMethod === "kart" ? "💳 Kart" : `📅 ${job.installments || 1} Taksit`} • KDV Dahil: {fmt(+(job.fee * 1.20).toFixed(2))}
                              {job.paymentMethod === "taksit" && (job.installments || 1) > 1 && ` • ${fmt(+((job.fee * 1.20) / (job.installments || 1)).toFixed(2))}/ay`}
                            </Badge>
                          )}
                          {job.fee > 0 && job.paymentMethod === "nakit" && (
                            <Badge className="bg-muted text-muted-foreground border-border text-[11px]">💵 Nakit</Badge>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <code className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded font-mono">{job.trackingCode}</code>
                        <Clipboard
                          className="h-3 w-3 text-muted-foreground cursor-pointer hover:text-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(job.trackingCode);
                            toast({ title: "Takip kodu kopyalandı!" });
                          }}
                        />
                        <Link2
                          className="h-3 w-3 text-muted-foreground cursor-pointer hover:text-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            const url = `${window.location.origin}/takip?kod=${encodeURIComponent(job.trackingCode)}`;
                            navigator.clipboard.writeText(url);
                            toast({ title: "Takip bağlantısı kopyalandı!", description: "Müşteriye iletebilirsiniz." });
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="PDF olarak yazdır" onClick={(e) => { e.stopPropagation(); handlePrintJob(job); }}>
                        <Printer className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      {!isEditing && (
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => startEditing(job)}>
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      )}
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  </div>

                  {/* Edit Mode */}
                  {isExpanded && isEditing && (
                    <div className="mt-4 pt-4 border-t border-border/60 space-y-4 animate-fade-in">
                      <div className="grid grid-cols-2 gap-3">
                        <Input placeholder="Ad *" value={editForm.customerName || ""} onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })} maxLength={50} />
                        <Input placeholder="Soyad *" value={editForm.customerSurname || ""} onChange={(e) => setEditForm({ ...editForm, customerSurname: e.target.value })} maxLength={50} />
                      </div>
                      <Input
                        placeholder="Telefon (05XX XXX XX XX)"
                        value={editForm.customerPhone || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 11);
                          setEditForm({ ...editForm, customerPhone: val });
                        }}
                        maxLength={11}
                        inputMode="numeric"
                      />

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Hizmet Türü</p>
                        <div className="flex gap-2 flex-wrap">
                          {(["remote", "freelance", "device"] as ServiceType[]).map((t) => (
                            <button
                              key={t}
                              onClick={() => setEditForm({ ...editForm, serviceType: t })}
                              className={`px-3 py-2 rounded-lg border text-sm transition-all ${
                                editForm.serviceType === t
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border bg-card text-muted-foreground hover:border-primary/40"
                              }`}
                            >
                              {SERVICE_LABELS[t]}
                            </button>
                          ))}
                        </div>
                      </div>

                      {editForm.serviceType === "remote" && (
                        <Input placeholder="RustDesk ID" value={(editForm as any).rustdeskId || ""} onChange={(e) => setEditForm({ ...editForm, rustdeskId: e.target.value } as any)} maxLength={50} />
                      )}

                      {editForm.serviceType === "device" && (
                        <>
                          <Input placeholder="Cihaz Adı / Modeli" value={editForm.deviceName || ""} onChange={(e) => setEditForm({ ...editForm, deviceName: e.target.value })} maxLength={100} />
                          <div>
                            <p className="text-sm text-muted-foreground mb-2">Aksesuarlar</p>
                            <div className="flex gap-2 mb-2">
                              <Input placeholder="Aksesuar ekle" value={newEditAccessory} onChange={(e) => setNewEditAccessory(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddEditAccessory()} maxLength={50} />
                              <Button size="sm" variant="outline" onClick={handleAddEditAccessory}><Plus className="h-4 w-4" /></Button>
                            </div>
                            {editAccessories.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {editAccessories.map((a) => (
                                  <Badge key={a.id} variant="secondary" className="gap-1">
                                    {a.name}
                                    <XCircle className="h-3 w-3 cursor-pointer" onClick={() => setEditAccessories(editAccessories.filter((x) => x.id !== a.id))} />
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <Input type="number" placeholder="Ücret (₺)" value={editForm.fee ?? ""} onChange={(e) => setEditForm({ ...editForm, fee: parseFloat(e.target.value) || 0 })} min={0} />
                        <Input type="number" placeholder="Ödenen Tutar (₺)" value={(editForm as any).paidAmount ?? ""} onChange={(e) => setEditForm({ ...editForm, paidAmount: parseFloat(e.target.value) || 0 } as any)} min={0} />
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant={((editForm as any).paidAmount ?? 0) >= (editForm.fee ?? 0) && (editForm.fee ?? 0) > 0 ? "default" : "outline"} className="flex-1" onClick={() => setEditForm({ ...editForm, paidAmount: editForm.fee ?? 0 } as any)}>
                          ✓ Ödendi
                        </Button>
                        <Button type="button" size="sm" variant={((editForm as any).paidAmount ?? 0) === 0 ? "default" : "outline"} className="flex-1" onClick={() => setEditForm({ ...editForm, paidAmount: 0 } as any)}>
                          ✗ Ödenmedi
                        </Button>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">🧰 Malzeme Gideri (₺)</p>
                        <Input type="number" placeholder="Malzeme maliyeti" value={(editForm as any).materialCost ?? ""} onChange={(e) => setEditForm({ ...editForm, materialCost: parseFloat(e.target.value) || 0 } as any)} min={0} />
                      </div>
                      <PaymentMethodSelector
                        method={((editForm as any).paymentMethod as PaymentMethod) || "nakit"}
                        installments={Number((editForm as any).installments) || 1}
                        onChange={(method, installments) => setEditForm({ ...editForm, paymentMethod: method, installments } as any)}
                        fee={Number(editForm.fee) || 0}
                        paid={Number((editForm as any).paidAmount) || 0}
                      />
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">📅 Söz Verilen Ödeme Tarihi</p>
                        <Input type="date" value={(editForm as any).promisedPaymentDate || ""} onChange={(e) => setEditForm({ ...editForm, promisedPaymentDate: e.target.value } as any)} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {([["readyAt","✅ Cihaz Hazır Olma Tarihi"],["lastCustomerNotifiedAt","📞 Müşteriye Son Bildirim"],["collectedAt","📦 Teslim Alınma Tarihi"]] as const).map(([k,l]) => (
                          <div key={k}>
                            <p className="text-xs text-muted-foreground mb-1">{l}</p>
                            <div className="flex gap-1">
                              <Input type="date" value={(editForm as any)[k] || ""} onChange={(e) => setEditForm({ ...editForm, [k]: e.target.value } as any)} />
                              <Button type="button" size="sm" variant="outline" onClick={() => { const t = new Date(); setEditForm({ ...editForm, [k]: `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}` } as any); }}>Bugün</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      {(() => { const d = uncollectedDays((editForm as any).readyAt, (editForm as any).collectedAt); return d !== null ? <p className="text-xs text-amber-400">⏱️ Teslim alınmama süresi: {d} gün</p> : null; })()}
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">🗓️ Yapılacak Gün & Saat</p>
                        <Input type="datetime-local" value={(editForm as any).scheduledAt || ""} onChange={(e) => setEditForm({ ...editForm, scheduledAt: e.target.value } as any)} />
                      </div>
                      <Textarea placeholder="Notlar" value={editForm.notes || ""} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} maxLength={500} rows={2} />

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Durum</p>
                        <div className="flex gap-2 flex-wrap">
                          {(["pending", "in_progress", "completed", "postponed"] as JobStatus[]).map((s) => (
                            <button
                              key={s}
                              onClick={() => setEditForm({ ...editForm, status: s })}
                              className={`px-3 py-2 rounded-lg border text-sm transition-all ${
                                editForm.status === s
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border bg-card text-muted-foreground hover:border-primary/40"
                              }`}
                            >
                              {STATUS_LABELS[s]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <Textarea
                        placeholder="Yapılan işlem notu"
                        value={editForm.completionNotes || ""}
                        onChange={(e) => setEditForm({ ...editForm, completionNotes: e.target.value })}
                        rows={2}
                        className="text-sm"
                        maxLength={500}
                      />

                      {/* Steps — still editable in edit mode */}
                      <JobStepsEditor steps={job.steps} onChange={(steps) => saveSteps(job, steps)} />


                      <div className="flex gap-2 justify-end pt-2">
                        <Button size="sm" variant="outline" className="gap-1" onClick={cancelEditing}>
                          <X className="h-3 w-3" /> İptal
                        </Button>
                        <Button size="sm" className="gap-1" onClick={() => handleSaveEdit(job)}>
                          <Save className="h-3 w-3" /> Kaydet
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Normal expanded details (non-edit mode) */}
                  {isExpanded && !isEditing && (
                    <div className="mt-4 pt-4 border-t border-border/60 space-y-4 animate-fade-in">
                      {job.accessories.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Aksesuarlar</p>
                          <div className="flex flex-wrap gap-1">
                            {job.accessories.map((a) => (
                              <Badge key={a.id} variant="outline" className="text-xs">{a.name}</Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {job.notes && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Notlar</p>
                          <p className="text-sm text-foreground/80">{job.notes}</p>
                        </div>
                      )}

                      <JobStepsEditor steps={job.steps} onChange={(steps) => saveSteps(job, steps)} />


                      {job.status !== "completed" && (
                        <Textarea
                          placeholder="Tamamlanınca yapılan işlemi yazın..."
                          value={completionNotes[job.id] || job.completionNotes || ""}
                          onChange={(e) => setCompletionNotes({ ...completionNotes, [job.id]: e.target.value })}
                          rows={2}
                          className="text-sm"
                          maxLength={500}
                        />
                      )}
                      {job.status === "completed" && job.completionNotes && (
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Yapılan İşlem</p>
                          <p className="text-sm text-green-400/80">{job.completionNotes}</p>
                        </div>
                      )}

                      {job.fee > 0 && job.paidAmount < job.fee && (
                        <div className="flex items-center gap-2 p-2 rounded-lg border border-red-500/30 bg-red-500/5">
                          <Banknote className="h-4 w-4 text-red-400 shrink-0" />
                          <span className="text-xs text-red-400 font-medium flex-1">
                            {job.paidAmount > 0
                              ? `Kalan: ${fmt(job.fee - job.paidAmount)}`
                              : `Ödenmedi: ${fmt(job.fee)}`}
                          </span>
                          <Button size="sm" className="gap-1 text-xs h-7 bg-green-600 hover:bg-green-700" onClick={() => handleMarkPaid(job)}>
                            <CheckCircle2 className="h-3 w-3" /> Ödendi İşaretle
                          </Button>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2">
                        {job.status !== "in_progress" && job.status !== "completed" && (
                          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => handleStatusChange(job, "in_progress")}>
                            <ArrowRight className="h-3 w-3" /> İşleme Al
                          </Button>
                        )}
                        {job.status !== "completed" && (
                          <Button size="sm" className="gap-1 text-xs bg-green-600 hover:bg-green-700" onClick={() => handleStatusChange(job, "completed")}>
                            <CheckCircle2 className="h-3 w-3" /> Tamamla
                          </Button>
                        )}
                        {job.status !== "completed" && job.status !== "postponed" && (
                          <Button size="sm" variant="outline" className="gap-1 text-xs text-orange-400 border-orange-500/30 hover:bg-orange-500/10" onClick={() => handleStatusChange(job, "postponed")}>
                            <CalendarClock className="h-3 w-3" /> Yarına Ertele
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="gap-1 text-xs text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleDelete(job.id)}>
                          <Trash2 className="h-3 w-3" /> Sil
                        </Button>
                      </div>

                      <p className="text-xs text-muted-foreground">Oluşturulma: {new Date(job.createdAt).toLocaleString("tr-TR")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        </>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
