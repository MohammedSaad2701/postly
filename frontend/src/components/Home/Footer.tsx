import { Link } from "react-router-dom";

const footerLinks = {
    Product: ["Features", "How it works", "Pricing", "Changelog"],
    Company: ["About", "Blog", "Careers", "Press"],
    Legal: ["Privacy", "Terms", "Security", "Cookies"],
};

export default function Footer() {
    return (
        <footer style={{ background: "var(--color-slate-50)", borderTop: "1px solid var(--postly-line-soft)" }}>
            <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
                <div className="mb-20 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-5">
                    {/* Brand */}
                    <div className="lg:col-span-2">
                        <Link to="/" onClick={() => scrollTo(0, 0)} className="inline-flex items-center gap-2 mb-5">
                            <span className="font-medium font-serif text-xl text-gray-800">postly</span>
                        </Link>
                        <p className="text-sm text-gray-500 leading-relaxed max-w-xs">The AI-powered social media scheduler that helps creators and teams grow faster with less effort.</p>
                    </div>

                    {/* Links */}
                    {Object.entries(footerLinks).map(([category, links]) => (
                        <div key={category}>
                            <div className="mb-5 font-mono text-[11px] uppercase tracking-[0.16em] text-gray-600">{category}</div>
                            <ul className="space-y-1">
                                {links.map((link) => (
                                    <li key={link}>
                                        <a href="#" className="text-sm text-gray-500 transition-colors duration-200 hover:text-gray-900">
                                            {link}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8" style={{ borderTop: "1px solid var(--postly-line-soft)" }}>
                    <p className="text-xs text-gray-400">© {new Date().getFullYear()} postly. All rights reserved.</p>
                    <div className="flex items-center gap-6">
                        <a href="#" className="text-xs text-gray-400 transition-colors duration-200 hover:text-gray-700">
                            Privacy Policy
                        </a>
                        <a href="#" className="text-xs text-gray-400 transition-colors duration-200 hover:text-gray-700">
                            Terms of Service
                        </a>
                        <Link to="/login" className="text-xs text-gray-400 transition-colors duration-200 hover:text-gray-700">
                            Sign In
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
