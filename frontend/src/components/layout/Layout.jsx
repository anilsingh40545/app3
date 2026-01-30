import React from 'react';
import Header from './Header';
import Footer from './Footer';
import WhatsAppWidget from '../common/WhatsAppWidget';
import { Toaster } from '../ui/sonner';

const Layout = ({ children }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pt-[calc(40px+64px)] lg:pt-[calc(40px+80px)]">
        {children}
      </main>
      <Footer />
      <WhatsAppWidget />
      <Toaster position="top-right" richColors />
    </div>
  );
};

export default Layout;
