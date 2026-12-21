import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FixedBackdrop } from "@/components/landing/FixedBackdrop";
import {
  CallToAction,
  Developers,
  Features,
  Footer,
  HowItWorks,
} from "@/components/landing/Sections";

export default function Home() {
  return (
    <>
      <FixedBackdrop />
      <Navbar />
      <main className="relative z-10">
        <Hero />
        <HowItWorks />
        <Features />
        <Developers />
        <CallToAction />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </>
  );
}
