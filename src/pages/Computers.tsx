import { useEffect } from "react";
import Header from "@/components/Header";
import ComputerShowcase from "@/components/ComputerShowcase";
import Footer from "@/components/Footer";

const Computers = () => {
  useEffect(() => { document.title = "Bilgisayarlar | Dur Bilişim Teknolojileri Mersin"; window.scrollTo(0, 0); }, []);
  return (
    <div className="min-h-screen">
      <Header />
      <ComputerShowcase />
      <Footer />
    </div>
  );
};

export default Computers;
