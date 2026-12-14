interface KingdomBackdropProps {
  isDark: boolean;
}

const STARS = [
  { top: '8%', left: '12%', size: 3, delay: '0s' },
  { top: '14%', left: '28%', size: 2, delay: '0.7s' },
  { top: '10%', left: '66%', size: 2.5, delay: '1.3s' },
  { top: '22%', left: '88%', size: 3, delay: '0.4s' },
  { top: '28%', left: '18%', size: 2, delay: '1.8s' },
  { top: '34%', left: '76%', size: 2.5, delay: '0.9s' },
  { top: '42%', left: '8%', size: 3, delay: '2.1s' },
  { top: '48%', left: '92%', size: 2, delay: '1.1s' },
  { top: '58%', left: '22%', size: 2, delay: '2.4s' },
  { top: '64%', left: '82%', size: 3, delay: '0.3s' },
  { top: '18%', left: '48%', size: 2, delay: '1.5s' },
  { top: '74%', left: '14%', size: 2.5, delay: '2.0s' },
  { top: '70%', left: '64%', size: 2, delay: '0.6s' },
  { top: '25%', left: '4%', size: 2, delay: '1.9s' },
  { top: '6%', left: '82%', size: 2.5, delay: '2.6s' },
];

export function KingdomBackdrop({ isDark }: KingdomBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* Night sky: Moon Kingdom (Honeylune Ridge) */}
      <div
        className={`absolute inset-0 kingdom-sky-night transition-opacity duration-500 ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Twinkling starfield */}
        {STARS.map((star, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-sky-100 animate-twinkle"
            style={{
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              boxShadow: '0 0 8px rgba(186, 230, 253, 0.85)',
            }}
          />
        ))}

        {/* Distant glowing blue Earth in the Moon Kingdom sky */}
        <div
          className="absolute right-[7%] top-[10%] hidden sm:block h-20 w-20 rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(circle at 32% 30%, #9be7ff 0%, #3b9eff 46%, #133c8a 82%, #0a1b4a 100%)',
            boxShadow:
              '0 0 42px rgba(96, 185, 255, 0.42), inset -10px -10px 22px rgba(4, 10, 32, 0.72)',
          }}
        />

        {/* Soft Moon Kingdom crater horizon curve */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-28 sm:h-40 opacity-35"
        >
          <path
            d="M0,150 Q360,72 720,126 T1440,114 L1440,220 L0,220 Z"
            fill="url(#lunarHill)"
          />
          <defs>
            <linearGradient id="lunarHill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#425d9e" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#081028" stopOpacity="0.95" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Day sky: Cloud & Cascade Kingdom */}
      <div
        className={`absolute inset-0 kingdom-sky-day transition-opacity duration-500 ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Warm sunlit aura */}
        <div
          className="absolute -right-12 -top-12 h-72 w-72 rounded-full opacity-75 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(255,248,196,0.95) 0%, rgba(255,248,196,0) 70%)',
          }}
        />

        {/* Fluffy Odyssey clouds along the bottom horizon */}
        <svg
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-36 sm:h-48 opacity-85 animate-cloud-drift"
        >
          <path
            d="M0,195 C80,145 170,150 235,180 C295,120 420,118 485,168 C550,125 660,130 725,172 C795,112 935,115 1005,168 C1085,126 1195,134 1260,175 C1325,142 1395,148 1440,170 L1440,260 L0,260 Z"
            fill="rgba(255,255,255,0.62)"
          />
          <path
            d="M0,225 C110,180 220,182 315,212 C405,165 545,168 630,210 C725,175 845,175 935,212 C1040,168 1185,172 1280,210 C1355,188 1405,190 1440,202 L1440,260 L0,260 Z"
            fill="rgba(255,255,255,0.92)"
          />
        </svg>
      </div>
    </div>
  );
}
