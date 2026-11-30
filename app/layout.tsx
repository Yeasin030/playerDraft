import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Live Cricket Auction Arena - Ambagan Premier League',
  description: 'Real-time IPL-style Live Cricket Player Draft and Auction System for Ambagan Premier League.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#030717] text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white relative">
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.12),transparent)] pointer-events-none z-0" />
        {children}
      </body>
    </html>
  );
}
