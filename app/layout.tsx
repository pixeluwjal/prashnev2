// app/layout.tsx
import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { theme } from '@/theme/theme';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const inter = Inter({ 
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const poppins = Poppins({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'Prashne - AI Interview Platform',
  description: 'Practice and conduct AI-powered interviews',
  icons: {
    icon: '/favicon.ico', // Add your favicon
    apple: '/favicon.ico', // For Apple devices
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <head>
        {/* Additional meta tags for better SEO and PWA support */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#7B3AED" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Prashne AI" />
      </head>
      <body>
        <ThemeProvider theme={theme}>
          <CssBaseline />
            {children}
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
                borderRadius: '12px',
                fontSize: '14px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
              },
              success: {
                style: {
                  background: '#7B3AED',
                  border: '1px solid rgba(123, 58, 237, 0.3)',
                },
                iconTheme: {
                  primary: '#fff',
                  secondary: '#7B3AED',
                },
              },
              error: {
                style: {
                  background: '#ef4444',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                },
                iconTheme: {
                  primary: '#fff',
                  secondary: '#ef4444',
                },
              },
              loading: {
                style: {
                  background: '#363636',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                },
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}