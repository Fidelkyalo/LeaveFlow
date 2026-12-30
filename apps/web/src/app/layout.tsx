import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: "LeaveFlow - You've got to rest.",
  description:
    'Intelligent multi-tenant HRMS and Leave Management Platform with configurable workflows, eligibility checking, permanent case files, and multilingual support.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0f6b5c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
