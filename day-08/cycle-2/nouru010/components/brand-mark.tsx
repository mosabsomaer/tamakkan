// The TANMIA 360 mark: a red square frame holding a 360° ring, beside the
// Arabic and Latin wordmark. Pure SVG and text, so it stays sharp at any size.
export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <svg
        viewBox="0 0 48 48"
        className="size-12 shrink-0"
        role="img"
        aria-label="360"
      >
        <rect width="48" height="48" className="fill-brand" />
        {/* An open ring with an arrowhead: one full turn, 360 degrees */}
        <path
          d="M24 9a15 15 0 1 1-13.6 8.7"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="square"
        />
        <path d="M7.4 13.6 12.6 15.3 9.4 19.6Z" fill="white" />
        <text
          x="24"
          y="28.2"
          textAnchor="middle"
          fill="white"
          fontSize="11"
          fontWeight="800"
          fontFamily="var(--font-sans)"
          letterSpacing="-0.4"
        >
          360
        </text>
      </svg>
      <div className="leading-none">
        <p
          lang="ar"
          dir="rtl"
          className="font-arabic text-2xl font-bold text-brand"
        >
          تنمية
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-bold tracking-[0.28em] text-foreground">
          TANMIA
          <span className="bg-brand px-1 py-0.5 tracking-normal text-white">
            360
          </span>
        </p>
      </div>
    </div>
  )
}

// Red L-shaped brackets on each corner: the geometric frame around a panel
export function CornerFrame({ children }: { children: React.ReactNode }) {
  const corner = 'pointer-events-none absolute size-5 border-brand'
  return (
    <div className="relative p-2">
      <span
        aria-hidden
        className={`${corner} top-0 left-0 border-t-3 border-l-3`}
      />
      <span
        aria-hidden
        className={`${corner} top-0 right-0 border-t-3 border-r-3`}
      />
      <span
        aria-hidden
        className={`${corner} bottom-0 left-0 border-b-3 border-l-3`}
      />
      <span
        aria-hidden
        className={`${corner} right-0 bottom-0 border-r-3 border-b-3`}
      />
      {children}
    </div>
  )
}
