import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";
import { useAuth } from "../../context/authContext";

export default function Navbar() {
    const { user } = useAuth()
    const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === "dark")

    const toggleTheme = () => {
        const nextTheme = isDark ? "light" : "dark";
        document.documentElement.dataset.theme = nextTheme;
        localStorage.setItem("postly-theme", nextTheme);
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#FFFCF0" : "#13120D");
        setIsDark(!isDark);
    };

    return (
        <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-lg">
            <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:h-[72px] sm:px-8">
                <Link to="/" onClick={() => scrollTo(0, 0)} className="flex items-center gap-2 transition-opacity hover:opacity-70">
                    <span className="font-sans text-[26px] font-medium leading-none tracking-[-0.06em] text-slate-900">postly</span>
                </Link>
                <div className="ml-auto flex items-center gap-5 sm:gap-10">
                    <div className="hidden items-center gap-5 text-[15px] font-medium text-slate-900 md:flex lg:gap-8">
                        <a href="#features" className="transition-opacity hover:opacity-60">Features</a>
                        <a href="#how-it-works" className="transition-opacity hover:opacity-60">How it works</a>
                        <a href="#pricing" className="transition-opacity hover:opacity-60">Pricing</a>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-6">
                        {!user && (
                            <Link to="/login" className="hidden text-[15px] font-medium text-slate-900 transition-opacity hover:opacity-60 sm:block">
                                Sign In
                            </Link>
                        )}
                        <button type="button" onClick={toggleTheme} aria-pressed={isDark} aria-label={`Switch to ${isDark ? "light" : "dark"} theme`} title={`Switch to ${isDark ? "light" : "dark"} theme`} className="grid size-9 place-items-center text-slate-900 transition-colors hover:text-amber-700">
                            <span aria-hidden="true" className={`theme-toggle-mark${isDark ? " theme-toggle-mark--dark" : ""}`} />
                        </button>
                        <Link to={user ? "/dashboard" : "/login"} className="flex items-center gap-2 border border-amber-400 bg-amber-400 px-5 py-3 text-[15px] font-medium text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500">
                            {user ? "Go to Dashboard" : "Get Started"} <ArrowRightIcon className="size-4" />
                        </Link>
                    </div>
                </div>
            </div>
        </nav>
    );
}
