const steps = [
    { step: "01", title: "Connect Your Accounts", description: "Link your social profiles in seconds. We support Twitter, LinkedIn, Facebook, and Instagram." },
    { step: "02", title: "Create or Generate Content", description: "Write your own post or let our AI craft a caption and image based on your prompt." },
    { step: "03", title: "Schedule & Publish", description: "Pick a time, select your platforms, and hit schedule. We handle publishing automatically." },
];

export default function HowItWorks() {
    return (
        <section id="how-it-works" className="border-b border-slate-200 bg-white py-32">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <div className="mb-16 max-w-2xl">
                    <div className="mb-6 font-mono text-[11px] tracking-[0.16em] uppercase text-amber-700">
                        A considered workflow
                    </div>
                    <h2 className="font-serif text-4xl font-normal leading-[1.04] tracking-[-0.04em] text-gray-900 sm:text-6xl">
                        Up and running in <span className="text-gray-400">minutes</span>
                    </h2>
                    <p className="mt-6 max-w-lg text-lg leading-relaxed text-gray-500">No complicated onboarding, no steep learning curve. Just connect, create, and grow.</p>
                </div>

                <div className="grid grid-rows-3 border-t border-slate-200">
                    {steps.map((s) => (
                        <div key={s.step} className="grid min-h-[180px] grid-cols-[44px_minmax(0,1fr)] grid-rows-[auto_auto] items-center gap-x-5 gap-y-2 border-b border-slate-200 py-8 sm:gap-x-8 md:min-h-[144px] md:grid-cols-[44px_minmax(0,0.8fr)_minmax(0,1.2fr)] md:grid-rows-1">
                            <div className="row-span-2 flex size-11 shrink-0 items-center justify-center border border-amber-500 bg-amber-50 md:row-span-1">
                                <span className="font-mono text-[11px] text-slate-900">{s.step}</span>
                            </div>
                            <h3 className="text-lg font-medium tracking-tight text-slate-900">{s.title}</h3>
                            <p className="col-start-2 w-full text-left text-sm leading-relaxed text-slate-500 md:col-start-3">{s.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
