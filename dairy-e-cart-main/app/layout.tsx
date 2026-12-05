import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import { CartProvider } from '@/contexts/cart-context'
import { AuthProvider } from '@/contexts/auth-context'
import { NotificationProvider } from '@/contexts/notification-context'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Toaster } from '@/components/ui/sonner'
import { SplashScreen } from '@/components/splash-screen'
import { PWARegister } from '@/components/pwa-register'
import { ResponsivePwaShell } from '@/components/responsive-pwa-shell'

export const metadata: Metadata = {
  title: 'DairyFresh - Farm Fresh Dairy Products',
  description: 'Get farm-fresh dairy products delivered to your doorstep. Fresh milk, yogurt, cheese, and more with subscription options.',
  keywords: ['dairy', 'milk', 'fresh', 'organic', 'delivery', 'subscription'],
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/icon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DairyFresh',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    siteName: 'DairyFresh',
    title: 'DairyFresh - Farm Fresh Dairy Products',
    description: 'Get farm-fresh dairy products delivered to your doorstep.',
  },
  twitter: {
    card: 'summary',
    title: 'DairyFresh - Farm Fresh Dairy Products',
    description: 'Get farm-fresh dairy products delivered to your doorstep.',
  },
}

export const viewport: Viewport = {
  themeColor: '#11422C',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <PWARegister />
        <SplashScreen />
        <AuthProvider>
          <NotificationProvider>
            <CartProvider>
              <ResponsivePwaShell header={<Header />} footer={<Footer />}>
                {children}
              </ResponsivePwaShell>
              <Toaster />
            </CartProvider>
          </NotificationProvider>
        </AuthProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
