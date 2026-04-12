"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { LayoutDashboard, Compass, UserCircle, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Browse", href: "/pods/browse", icon: Compass },
  { label: "Profile", href: "/profile", icon: UserCircle },
];

export const Navbar = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 md:top-6 md:bottom-auto w-[calc(100%-2rem)] max-w-2xl px-4">
      <div className="glass-emerald rounded-3xl p-2 flex items-center justify-between shadow-2xl shadow-emerald-950/50">
        <Link href="/" className="hidden md:flex items-center space-x-2 px-4 group">
          <div className="w-8 h-8 rounded-full bg-gold-500 shadow-lg shadow-gold-500/50 group-hover:scale-110 transition-transform" />
          <span className="text-xl font-bold font-outfit text-white">ROSCA</span>
        </Link>
        
        <div className="flex items-center space-x-1 bg-white/5 rounded-2xl p-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300",
                  isActive 
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" 
                    : "text-white/60 hover:text-white hover:bg-white/5"
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline font-bold text-xs">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center space-x-2">
          <Link href="/pods/create">
             <button className="md:flex hidden items-center justify-center bg-gold-500 text-white w-10 h-10 rounded-xl hover:scale-110 active:scale-95 transition-all shadow-lg shadow-gold-500/20">
               <PlusCircle className="w-5 h-5" />
             </button>
          </Link>
          <div className="scale-75 origin-right">
            <WalletMultiButton />
          </div>
        </div>
      </div>
    </nav>
  );
};
