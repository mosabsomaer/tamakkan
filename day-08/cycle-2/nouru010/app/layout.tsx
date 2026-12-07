import type { ReactNode } from 'react'
import './globals.css'
import { Geist } from 'next/font/google'
import { cn } from '@/lib/utils'
import { Providers } from './providers'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

export const metadata = { title: 'Book a space: 360 Space' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn('font-sans', geist.variable)}>
      <body className="min-h-svh bg-muted/40 antialiased">
        <Providers>
          <main className="mx-auto w-full max-w-md px-4 py-12">{children}</main>
        </Providers>
      </body>
    </html>
  )
}
