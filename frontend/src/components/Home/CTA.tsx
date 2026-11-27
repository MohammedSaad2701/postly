import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";

export default function CTA() {
    return (
        <section className="bg-white py-20" style={{ backgroundImage: "var(--postly-ruling)" }}>
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <div
                    className="grid gap-8 py-10 sm:py-14 md:grid-cols-[1fr_auto] md:items-center md:gap-16"
                >
                    <div>
                        <div className="mb-6 font-mono text-[11px] uppercase tracking-[0.16em] text-amber-700">Ready to grow?</div>
                        <h2 className="font-serif text-4xl font-normal leading-[1.04] tracking-[-0.04em] text-gray-900 sm:text-6xl">
                            Automate your social
                            <br />
                            <span className="text-gray-400">media today</span>
                        </h2>
                        <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-500">Join creators and teams who trust postly to keep their social presence moving.</p>
                    </div>
                    <div className="flex flex-col items-start gap-3 md:items-stretch">
                        <Link to="/login" className="inline-flex w-full items-center justify-center gap-2 border border-amber-400 bg-amber-400 px-8 py-4 text-[15px] font-medium text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500 md:w-auto">
                            Get Started Free <ArrowRightIcon className="size-4" />
                        </Link>
                        <a href="#pricing" className="inline-flex w-full items-center justify-center gap-2 border border-slate-300 px-8 py-4 text-[15px] font-medium text-slate-800 transition-colors duration-200 hover:border-slate-500 hover:bg-slate-50 md:w-auto">
                            View Pricing
                        </a>
                        <p className="mt-2 text-xs text-gray-400">No credit card required · Cancel anytime</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
