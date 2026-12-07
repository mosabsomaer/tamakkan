import type { ReactNode } from 'react'
import './globals.css'
import { Geist, IBM_Plex_Sans_Arabic } from 'next/font/google'
import { BrandMark, CornerFrame } from '@/components/brand-mark'
import { cn } from '@/lib/utils'
import { Providers } from './providers'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['700'],
  variable: '--font-arabic',
})

export const metadata = { title: 'Book a space: TANMIA 360' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={cn('font-sans', geist.variable, arabic.variable)}
    >
      <body className="min-h-svh bg-brand-grid antialiased">
        <div className="h-1.5 bg-brand" />
        <Providers>
          <main className="mx-auto w-full max-w-md px-4 py-10">
            <header className="mb-8 flex items-end justify-between border-b-2 border-foreground pb-4">
              <BrandMark />
              <p className="text-right text-[0.65rem] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Space
                <br />
                booking
              </p>
            </header>
            <CornerFrame>{children}</CornerFrame>
          </main>
        </Providers>
      </body>
    </html>
  )
}
