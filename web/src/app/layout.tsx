// src/app/layout.tsx
import type { Metadata } from 'next';
import Providers from './providers';
import Header from '@/components/Header';
import Footer from '@/components/Footer'; // <- importe o Footer
import './globals.css';

export const metadata: Metadata = { title: 'Ecommerce', description: 'Loja' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      {/* body vira um flex container em coluna para “grudar” o footer no fim */}
      <body className="min-h-screen flex flex-col">
        <Providers>
          <Header />
          {/* main cresce para ocupar o espaço disponível */}
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
