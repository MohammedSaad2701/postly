import { Link } from "react-router-dom";
import { ArrowRightIcon, DotIcon } from "lucide-react";

const stats = [
    { value: "12", label: "Scheduled" },
    { value: "48", label: "Published" },
    { value: "04", label: "Channels" },
];

const activities = [
    { text: "Post published to LinkedIn & Twitter", time: "2m ago" },
    { text: "AI replied to 3 comments", time: "15m ago" },
    { text: "New post scheduled for tomorrow", time: "1h ago" },
];

export default function Hero() {
    return (
        <section className="relative overflow-hidden border-b border-slate-200">
            <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-20 sm:px-8 sm:pb-20 sm:pt-32">
                <div className="grid gap-10 md:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)] md:items-start lg:gap-16">
                    <div>
                        <div className="mb-7 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
                            <span className="size-2 bg-amber-400" aria-hidden="true" />
                            postly / Social publishing studio
                        </div>
                        <h1 className="font-serif text-[clamp(36px,6vw,100px)] font-normal leading-[0.98] tracking-[-0.055em] text-slate-900">
                            Make every post
                            <br />
                            <span className="text-gray-400">count.</span>
                        </h1>
                    </div>

                    <div className="md:pt-12">
                        <p className="max-w-lg text-lg leading-[1.6] text-slate-600 sm:text-xl">
                            Plan, create, and publish thoughtful social content from one calm, connected workspace.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/login" className="inline-flex items-center gap-3 border border-amber-400 bg-amber-400 px-6 py-3.5 text-sm font-medium text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500">
                                Start for free <ArrowRightIcon className="size-4" />
                            </Link>
                            <a href="#how-it-works" className="inline-flex items-center gap-3 border border-slate-300 px-6 py-3.5 text-sm font-medium text-slate-800 transition-colors duration-200 hover:border-slate-500 hover:bg-white">
                                Explore the workflow <ArrowRightIcon className="size-4" />
                            </a>
                        </div>
                        <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">No credit card required · Free plan available</p>
                    </div>
                </div>

                <div className="mt-20">
                    <div aria-hidden="true" className="-mx-5 border-t border-slate-200 sm:-mx-8" />
                    <div className="flex items-center justify-between pt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                        <span>01 / Your publishing workspace</span>
                        <span className="hidden sm:block">Create · Coordinate · Publish</span>
                    </div>
                </div>
            </div>

            <div className="relative mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
                <div className="border border-slate-300 bg-white">
                    <div className="flex items-center justify-between gap-4 border-b border-slate-300 bg-amber-400 px-4 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-900 sm:px-7">
                        <span className="truncate">postly / Content workspace / Social studio</span>
                        <span className="shrink-0 flex items-center gap-2"><span className="size-1.5 bg-slate-900" /> Ready</span>
                    </div>

                    <div className="grid md:grid-cols-[190px_1fr]">
                        <aside className="hidden border-r border-slate-200 bg-amber-50/70 p-6 md:block">
                            <p className="mb-4 text-[10px] uppercase tracking-[0.16em] text-slate-400">Workspace</p>
                            <div className="border-l-2 border-amber-500 bg-amber-100/70 px-3 py-2.5 text-xs font-medium text-slate-900">Overview</div>
                            <div className="border-l-2 border-transparent px-3 py-2.5 text-xs text-slate-500">Content queue</div>
                            <div className="border-l-2 border-transparent px-3 py-2.5 text-xs text-slate-500">Channels</div>
                            <div className="mt-8 border-t border-slate-200 pt-4 text-[10px] uppercase tracking-[0.12em] text-slate-400">Week 24 / 2026</div>
                        </aside>

                        <div className="p-5 sm:p-8" style={{ backgroundImage: "radial-gradient(var(--postly-dot) 1.15px, transparent 1.25px)", backgroundSize: "22px 22px" }}>
                            <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Overview / 01</p>
                                    <h2 className="mt-2 text-2xl font-medium tracking-tight text-slate-900">Your content, in motion</h2>
                                </div>
                                <span className="text-xs text-slate-500">Updated just now</span>
                            </div>

                            <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
                                {stats.map((stat) => (
                                    <div key={stat.label} className="border border-slate-200 bg-white/90 p-4 sm:p-5">
                                        <div className="text-xl sm:text-2xl font-medium tabular-nums text-slate-900">{stat.value}</div>
                                        <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">{stat.label}</div>
                                    </div>
                                ))}
                            </div>

                            <div className="border border-slate-200 bg-white/95 p-5 sm:p-6">
                                <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-slate-600">Recent activity</span>
                                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">Latest</span>
                                </div>
                                <div className="divide-y divide-slate-100">
                                    {activities.map((activity) => (
                                        <div key={activity.text} className="flex items-center gap-2 py-2.5">
                                            <DotIcon className="size-5 shrink-0 text-amber-600" />
                                            <span className="flex-1 text-xs text-slate-600">{activity.text}</span>
                                            <span className="shrink-0 text-[10px] text-slate-400">{activity.time}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
