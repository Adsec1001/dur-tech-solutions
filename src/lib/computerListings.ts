export interface ComputerListing {
  id: string;
  title: string;
  brand: string | null;
  model: string | null;
  device_type: string | null;
  cpu: string | null;
  gpu: string | null;
  ram: string | null;
  storage: string | null;
  screen: string | null;
  os: string | null;
  condition: string | null;
  warranty: string | null;
  price: number | null;
  stock: number;
  description: string | null;
  features: string[];
  image_urls: string[];
  is_active: boolean;
  sort_order: number;
}

export const SPEC_FIELDS: { key: keyof ComputerListing; label: string; placeholder: string }[] = [
  { key: "brand", label: "Marka", placeholder: "Örn: Asus" },
  { key: "model", label: "Model", placeholder: "Örn: Vivobook 15" },
  { key: "device_type", label: "Tür", placeholder: "Dizüstü / Masaüstü / All-in-One" },
  { key: "cpu", label: "İşlemci", placeholder: "Örn: Intel Core i5-12450H" },
  { key: "gpu", label: "Ekran Kartı", placeholder: "Örn: RTX 3050 4GB" },
  { key: "ram", label: "RAM", placeholder: "Örn: 16 GB DDR4" },
  { key: "storage", label: "Depolama", placeholder: "Örn: 512 GB NVMe SSD" },
  { key: "screen", label: "Ekran", placeholder: "Örn: 15.6\" FHD 144Hz" },
  { key: "os", label: "İşletim Sistemi", placeholder: "Örn: Windows 11 Pro" },
  { key: "condition", label: "Durum", placeholder: "Sıfır / İkinci El / Yenilenmiş" },
  { key: "warranty", label: "Garanti", placeholder: "Örn: 2 Yıl" },
];
