import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'مجمع الإمام النووي للعلوم الشرعية والعربية',
  description: 'نظام إدارة وأرشفة المراكز التعليمية',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
