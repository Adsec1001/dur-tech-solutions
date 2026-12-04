CREATE TABLE public.computer_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  brand text, model text, device_type text DEFAULT 'Dizüstü',
  cpu text, gpu text, ram text, storage text, screen text, os text,
  condition text DEFAULT 'Sıfır', warranty text,
  price numeric, stock integer NOT NULL DEFAULT 1,
  description text,
  features text[] NOT NULL DEFAULT '{}',
  image_urls text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.computer_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.computer_listings TO authenticated;
GRANT ALL ON public.computer_listings TO service_role;
ALTER TABLE public.computer_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public active listings" ON public.computer_listings FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Active or admin read" ON public.computer_listings FOR SELECT TO authenticated USING (is_active = true OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin insert" ON public.computer_listings FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin update" ON public.computer_listings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin delete" ON public.computer_listings FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX computer_listings_active_sort_idx ON public.computer_listings (is_active, sort_order);
CREATE TRIGGER computer_listings_updated BEFORE UPDATE ON public.computer_listings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();