import { CheckIcon } from "lucide-react";
import { Link } from "react-router-dom";

const pricingPlans = [
    {
        name: "Starter",
        price: "Free",
        period: "",
        description: "Perfect for creators just getting started with social media automation.",
        features: ["2 social accounts", "10 scheduled posts/month", "AI content (5 credits/mo)", "Basic dashboard"],
        cta: "Get Started Free",
        highlight: false,
    },
    {
        name: "Pro",
        price: "$29",
        period: "/month",
        description: "Everything you need to grow and automate your social presence.",
        features: ["Unlimited accounts", "Unlimited scheduling", "AI content (200 credits/mo)", "Priority support"],
        cta: "Start 14-day Free Trial",
        highlight: true,
    },
    {
        name: "Agency",
        price: "$79",
        period: "/month",
        description: "For teams and agencies managing multiple brands at scale.",
        features: ["Everything in Pro", "5 team members", "Unlimited AI credits", "Custom AI personas", "Dedicated support"],
        cta: "Contact Sales",
        highlight: false,
    },
];

export default function Pricing() {
    return (
        <section id="pricing" className="border-b border-slate-200 bg-white py-32">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <div className="mb-16 grid gap-8 md:grid-cols-[1fr_0.65fr] md:items-end">
                    <div>
                    <div className="mb-6 font-mono text-[11px] tracking-[0.16em] uppercase text-amber-700">
                        Simple pricing
                    </div>
                    <h2 className="font-serif text-4xl font-normal leading-[1.04] tracking-[-0.04em] text-gray-900 sm:text-6xl">
                        Plans for every stage
                        <br />
                        <span className="text-gray-400">of growth</span>
                    </h2>
                    </div>
                    <p className="max-w-md text-lg leading-relaxed text-gray-500 md:justify-self-end">Start free, upgrade when you're ready. Cancel anytime — no hidden fees.</p>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 lg:gap-6">
                    {pricingPlans.map((plan) => (
                    <div key={plan.name} className={`relative flex flex-col gap-7 border p-7 transition-colors duration-200 sm:p-8 ${plan.highlight ? "border-amber-500 bg-amber-50/60" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                        {plan.highlight && <div className="absolute right-0 top-0 border-b border-l border-amber-500 bg-amber-100 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-800">Most popular</div>}
                            <div>
                            <div className="mb-2 font-mono text-xs uppercase tracking-[0.14em] text-amber-700">{plan.name}</div>
                                <div className="flex items-end gap-1">
                                <span className="text-5xl font-normal tracking-tight text-slate-900">{plan.price}</span>
                                <span className="mb-1.5 text-sm text-slate-500">{plan.period}</span>
                                </div>
                            <p className="mt-4 text-sm leading-relaxed text-slate-500">{plan.description}</p>
                            </div>

                        <ul className="space-y-3 border-t border-slate-200 pt-5">
                                {plan.features.map((f) => (
                                <li key={f} className="flex items-center gap-3 text-sm text-slate-600">
                                    <CheckIcon className="size-3.5 shrink-0 text-amber-700" />
                                    <span>{f}</span>
                                    </li>
                                ))}
                            </ul>

                        <Link to="/#" className={`mt-auto border px-6 py-3 text-center text-sm font-medium transition-colors duration-200 ${plan.highlight ? "border-amber-400 bg-amber-400 text-slate-900 hover:bg-amber-500" : "border-slate-300 text-slate-900 hover:border-amber-500 hover:bg-amber-50"}`}>
                                {plan.cta}
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
