import { CalendarDaysIcon, Wand2Icon, Share2Icon, ZapIcon, BarChart3Icon, HashIcon } from "lucide-react";

const features = [
    {
        icon: CalendarDaysIcon,
        title: "Smart Scheduling",
        description: "Queue posts across all platforms with a single click. Set it once and let us handle the rest.",
    },
    {
        icon: Wand2Icon,
        title: "AI Content Generator",
        description: "Generate on-brand captions and stunning images with our built-in AI. Never stare at a blank page again.",
    },

    {
        icon: BarChart3Icon,
        title: "Activity Dashboard",
        description: "Get a bird's eye view of all published posts, scheduled content, and engagement activity in one place.",
    },
    {
        icon: Share2Icon,
        title: "Multi-Platform",
        description: "Connect Twitter, LinkedIn, Facebook, and Instagram. Post everywhere from one unified workspace.",
    },
    {
        icon: ZapIcon,
        title: "Instant Publishing",
        description: "Need to go live now? Publish immediately or schedule for peak engagement times with full timezone support.",
    },
    {
        icon: HashIcon,
        title: "Hashtag Suggestions",
        description: "Get AI-powered hashtag suggestions to reach a wider audience.",
    },
];

export default function Features() {
    return (
        <section id="features" className="bg-slate-50 py-32">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <div className="mb-16 grid gap-8 md:grid-cols-[1fr_0.65fr] md:items-end">
                    <div>
                    <div className="mb-6 font-mono text-[11px] tracking-[0.16em] uppercase text-amber-700">
                        Everything you need
                    </div>
                    <h2 className="font-serif text-4xl font-normal leading-[1.04] tracking-[-0.04em] text-gray-900 sm:text-6xl">
                        Automate your entire
                        <br />
                        <span className="text-gray-400">social media workflow</span>
                    </h2>
                    </div>
                    <p className="max-w-lg text-lg leading-relaxed text-slate-600 md:justify-self-end">From content creation to publishing, postly keeps your social presence coordinated so you can focus on what matters most.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-l border-t border-slate-200">
                    {features.map((f, index) => (
                    <div key={f.title} className="group border-r border-b border-slate-200 bg-white p-7 transition-colors duration-200 hover:bg-slate-50 sm:p-9">
                        <div className="mb-10 flex items-center justify-between">
                            <div className="flex size-11 items-center justify-center border border-slate-200 text-amber-700 transition-colors duration-200 group-hover:border-amber-400">
                                    <f.icon className="size-5" />
                                </div>
                            <span className="font-mono text-[10px] tracking-[0.14em] text-slate-400">0{index + 1}</span>
                            </div>
                        <h3 className="mb-3 text-lg font-medium tracking-tight text-slate-900">{f.title}</h3>
                        <p className="text-sm leading-relaxed text-slate-500">{f.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
