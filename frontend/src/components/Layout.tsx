import { useState } from "react"
import Sidebar from "./Sidebar"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { MenuIcon } from "lucide-react"
import { useAuth } from "../context/authContext"

const pageTitles :Record<string, string> ={
  "/dashboard" : "Dashboard",
  "/accounts" : "Social Account",
  "/schedule" : "Publishing Calendar",
  "/ai-composer" : "AI Composer"
}

function Layout() {
  const {isAuthenticated, isLoading} = useAuth()
  const location = useLocation()
  const title = pageTitles[location.pathname] || "postly"

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

if (isLoading) {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-10 h-10 border-4 border-red-200 border-t-red-600 rounded-full animate-spin"></div>
    </div>
  );
}

if(!isAuthenticated){
  return <Navigate to="/login" replace/>
}
  return (
    <div className="flex h-screen border-x-0 border-slate-200 bg-slate-50 font-sans md:mx-[clamp(16px,4vw,56px)] md:border-x">

{
isMobileMenuOpen &&
 <div className="fixed inset-0 bg-slate-900/50 z-40 md:hidden" 
 onClick={()=> setIsMobileMenuOpen(false)}/>
}

      <Sidebar isOpen={isMobileMenuOpen} setIsOpen={setIsMobileMenuOpen}/>

<div className="flex-1 flex flex-col overflow-hidden">
  <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4
  sm:px-6 xl:px-12 gap-4">

    <button className="md:hidden p-2 -ml-2 text-slate-500"
    onClick={()=> setIsMobileMenuOpen(true)}>
      <MenuIcon className="size-6"/>
    </button>
<div>
  <h1 className="text-lg font-semibold leading-tight tracking-tight text-slate-900">{title}</h1>
  <p className="mt-1 text-sm leading-tight text-slate-400 hidden md:block">Manage and automate your social presence</p>
</div>

  </header>
  <main className="flex-1 overflow-auto p-4 sm:p-6 xl:p-12">
    <Outlet/>
  </main>
</div>

    </div>
  )
}

export default Layout