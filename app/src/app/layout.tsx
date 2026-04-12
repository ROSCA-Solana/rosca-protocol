import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { WalletContextProvider } from "@/lib/solana/WalletContextProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "ROSCA Protocol | Trustless Rotating Savings",
  description: "Secure, transparent, and yield-bearing rotating savings and credit associations on Solana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body className="font-inter">
        <WalletContextProvider>
          <div className="relative min-h-screen">
            {/* Background Decorations */}
            <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-700/20 blur-[120px] rounded-full -z-10" />
            <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gold-900/10 blur-[120px] rounded-full -z-10" />
            
            <main className="relative z-10">
              {children}
            </main>
          </div>
        </WalletContextProvider>
      </body>
    </html>
  );
}
