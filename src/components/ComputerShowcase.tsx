import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Laptop, Check, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ComputerListing, SPEC_FIELDS } from "@/lib/computerListings";

const openWhatsApp = (name: string) =>
  window.open("https://wa.me/905397784000?text=Merhaba%20" + encodeURIComponent(name) + "%20hakkında%20bilgi%20almak%20istiyorum.", "_blank");

const ImageSlider = ({ c, height }: { c: ComputerListing; height: string }) => {
  if (!c.image_urls?.length) return <div className={`${height} bg-muted flex items-center justify-center`}><Laptop className="h-12 w-12 text-muted-foreground" /></div>;
  return (
    <Carousel className="w-full" opts={{ loop: true }} onClick={e => e.stopPropagation()}>
      <CarouselContent>
        {c.image_urls.map((url, i) => (
          <CarouselItem key={i}>
            <div className={`${height} overflow-hidden bg-muted`}><img src={url} alt={`${c.title} ${i + 1}`} className="w-full h-full object-contain" loading="lazy" /></div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {c.image_urls.length > 1 && (<><CarouselPrevious className="left-2 h-7 w-7" /><CarouselNext className="right-2 h-7 w-7" /></>)}
    </Carousel>
  );
};

const ComputerShowcase = ({ limit, showAllLink = false }: { limit?: number; showAllLink?: boolean }) => {
  const [selected, setSelected] = useState<ComputerListing | null>(null);
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["computer_listings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("computer_listings").select("*").eq("is_active", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as ComputerListing[];
    },
  });

  if (isLoading) return null;
  if (items.length === 0 && showAllLink) return null;
  const shown = limit ? items.slice(0, limit) : items;

  return (
    <section id="computers" className="py-20">
      <div className="container">
        <div className="text-center mb-12 animate-fade-in">
          <Laptop className="h-10 w-10 text-primary mx-auto mb-4" />
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Bilgisayarlar</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Mersin'de dizüstü ve masaüstü bilgisayarlar: tüm özellikleri, gerçek fotoğrafları ve garantisiyle.</p>
        </div>
        {shown.length === 0 ? (
          <p className="text-center text-muted-foreground">Yakında bilgisayarlar eklenecektir.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {shown.map(c => (
              <Card key={c.id} className="border-border hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden flex flex-col cursor-pointer" onClick={() => setSelected(c)}>
                <ImageSlider c={c} height="h-48" />
                <CardContent className="p-4 flex flex-col flex-1 gap-2">
                  <div className="flex gap-2 flex-wrap">
                    {c.condition && <Badge variant="secondary" className="text-xs">{c.condition}</Badge>}
                    <Badge variant={c.stock > 0 ? "default" : "destructive"} className="text-xs">{c.stock > 0 ? "Stokta" : "Tükendi"}</Badge>
                  </div>
                  <h3 className="font-semibold text-foreground leading-snug">{c.title}</h3>
                  <ul className="text-xs text-muted-foreground space-y-0.5">
                    {[c.cpu, c.ram, c.storage, c.gpu].filter(Boolean).map((s, i) => <li key={i} className="flex gap-1"><Check className="h-3 w-3 text-primary shrink-0 mt-0.5" />{s}</li>)}
                  </ul>
                  <div className="mt-auto pt-2 space-y-2">
                    {c.price ? <p className="text-xl font-bold text-primary">{c.price.toLocaleString("tr-TR")}₺</p> : null}
                    <Button className="w-full" onClick={e => { e.stopPropagation(); openWhatsApp(c.title); }}>Bilgi Al</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {showAllLink && items.length > (limit ?? 0) && (
          <div className="text-center mt-8">
            <Button asChild variant="outline" className="gap-2"><Link to="/bilgisayarlar">Tüm Bilgisayarlar <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={o => !o && setSelected(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.title}</DialogTitle>
                <DialogDescription>{[selected.brand, selected.model].filter(Boolean).join(" ")}</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg overflow-hidden"><ImageSlider c={selected} height="h-72 md:h-96" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {SPEC_FIELDS.filter(f => selected[f.key]).map(f => (
                  <div key={f.key} className="flex justify-between gap-3 border-b border-border/50 py-1.5">
                    <span className="text-muted-foreground">{f.label}</span>
                    <span className="text-foreground font-medium text-right">{String(selected[f.key])}</span>
                  </div>
                ))}
              </div>
              {selected.description && <p className="text-sm text-muted-foreground whitespace-pre-line">{selected.description}</p>}
              {selected.features?.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
                  {selected.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="h-4 w-4 text-primary shrink-0" />{f}</li>)}
                </ul>
              )}
              <div className="flex items-center justify-between gap-3 pt-2">
                {selected.price ? <p className="text-2xl font-bold text-primary">{selected.price.toLocaleString("tr-TR")}₺</p> : <span />}
                <Button onClick={() => openWhatsApp(selected.title)}>Bilgi Al</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default ComputerShowcase;
