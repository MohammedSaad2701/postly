import Navbar from "../components/Home/Navbar";
import Hero from "../components/Home/Hero";
import Features from "../components/Home/Features";
import HowItWorks from "../components/Home/HowItWorks";
import Pricing from "../components/Home/Pricing";
import CTA from "../components/Home/CTA";
import Footer from "../components/Home/Footer";

export default function Landing() {
    return (
        <div className="mx-[clamp(16px,4vw,56px)] min-h-screen border-x border-slate-200 bg-white text-slate-900 font-sans">
            <Navbar />
            <Hero />
            <Features />
            <HowItWorks />
            <Pricing />
            <CTA />
            <Footer />
        </div>
    );
}
