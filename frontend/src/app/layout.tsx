import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NexaERP - Product Management',
  description: 'Multi-tenant ERP SaaS for product management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}