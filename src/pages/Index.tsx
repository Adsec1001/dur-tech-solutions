import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Services from "@/components/Services";
import PeripheralSales from "@/components/PeripheralSales";
import ComputerShowcase from "@/components/ComputerShowcase";
import Downloads from "@/components/Downloads";
import TrackingSection from "@/components/TrackingSection";
import Testimonials from "@/components/Testimonials";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
      <Services />
      <ComputerShowcase limit={8} showAllLink />
      <PeripheralSales />
      <Downloads />
      <TrackingSection />
      <Testimonials />
      <Contact />
      <Footer />
    </div>
  );
};

export default Index;
