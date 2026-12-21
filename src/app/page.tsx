import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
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
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Developers />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
