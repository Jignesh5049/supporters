import React from 'react';

/** Soft 3D cobalt-blue shield with floating mail, chart, and heart glassmorphic badges. */
export function AuthHeroIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[280px] mx-auto drop-shadow-[0_18px_28px_rgba(29,78,216,0.16)] ${className}`}
    >
      <defs>
        <linearGradient
          id="authShieldGrad"
          x1="100"
          y1="36"
          x2="220"
          y2="206"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="authGlassGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Soft ambient arc */}
      <path
        d="M16 196C72 152 152 132 304 114"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Motion sparkles */}
      <path
        d="M84 68L72 56M74 86L58 82M102 52L96 36"
        stroke="#2563EB"
        strokeOpacity="0.65"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Main 3D shield */}
      <path
        d="M160 46L106 72V124C106 164 129 194 160 206C191 194 214 164 214 124V72L160 46Z"
        fill="url(#authShieldGrad)"
      />
      <path
        d="M160 52L112 75V123C112 158 132 185 160 197C188 185 208 158 208 123V75L160 52Z"
        stroke="#93C5FD"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      {/* Twin user silhouettes on shield */}
      <circle cx="149" cy="108" r="10.5" fill="#FFFFFF" />
      <path
        d="M131 140C131 129 139 122 149 122C159 122 167 129 167 140V143H131V140Z"
        fill="#FFFFFF"
      />
      <circle cx="174" cy="112" r="8" fill="#DBEAFE" />
      <path d="M164 143C164 134 170 128 178 128C185 128 190 133 190 143H164Z" fill="#DBEAFE" />

      {/* Left mail tile */}
      <g transform="translate(36 122) rotate(-10)">
        <rect
          width="58"
          height="58"
          rx="16"
          fill="url(#authGlassGrad)"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <rect x="14" y="19" width="30" height="20" rx="5" fill="#2563EB" />
        <path
          d="M16 21L29 31L42 21"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Top-right analytics tile */}
      <g transform="translate(230 70) rotate(10)">
        <rect
          width="56"
          height="56"
          rx="16"
          fill="url(#authGlassGrad)"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <rect x="15" y="30" width="6" height="12" rx="3" fill="#60A5FA" />
        <rect x="25" y="23" width="6" height="19" rx="3" fill="#2563EB" />
        <rect x="35" y="16" width="6" height="26" rx="3" fill="#1D4ED8" />
      </g>

      {/* Bottom-right heart tile */}
      <g transform="translate(212 146) rotate(-8)">
        <rect
          width="54"
          height="54"
          rx="16"
          fill="url(#authGlassGrad)"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <path
          d="M27 37C27 37 16 30 16 22.5C16 19 18.8 16.5 22 16.5C24.2 16.5 26 17.7 27 19.3C28 17.7 29.8 16.5 32 16.5C35.2 16.5 38 19 38 22.5C38 30 27 37 27 37Z"
          fill="#2563EB"
        />
      </g>
    </svg>
  );
}

/** Cute 3D cobalt-and-white storefront awning with floating business growth tiles. */
export function StorefrontIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 170"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[200px] drop-shadow-[0_14px_24px_rgba(29,78,216,0.16)] ${className}`}
    >
      <defs>
        <linearGradient
          id="storeBodyGrad"
          x1="54"
          y1="68"
          x2="168"
          y2="152"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>

      {/* Sparkles */}
      <path
        d="M168 30L174 18M184 42L194 36"
        stroke="#2563EB"
        strokeOpacity="0.65"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Storefront base */}
      <rect x="52" y="74" width="116" height="72" rx="14" fill="url(#storeBodyGrad)" />
      {/* Door & window */}
      <rect x="70" y="96" width="38" height="34" rx="8" fill="#EFF6FF" />
      <rect x="122" y="94" width="30" height="52" rx="8" fill="#1E40AF" />
      <circle cx="129" cy="120" r="2.5" fill="#93C5FD" />

      {/* Striped awning */}
      <path d="M44 74C44 58 54 50 68 50H152C166 50 176 58 176 74H44Z" fill="#DBEAFE" />
      <path d="M44 74H66V82C66 88.6 60.6 94 54 94C48.5 94 44 89.5 44 84V74Z" fill="#2563EB" />
      <path d="M66 74H88V84C88 89.5 83.5 94 77 94C70.9 94 66 89.1 66 83V74Z" fill="#FFFFFF" />
      <path d="M88 74H110V84C110 89.5 105.5 94 99 94C92.9 94 88 89.1 88 83V74Z" fill="#2563EB" />
      <path
        d="M110 74H132V84C132 89.5 127.5 94 121 94C114.9 94 110 89.1 110 83V74Z"
        fill="#FFFFFF"
      />
      <path
        d="M132 74H154V84C154 89.5 149.5 94 143 94C136.9 94 132 89.1 132 83V74Z"
        fill="#2563EB"
      />
      <path
        d="M154 74H176V84C176 89.5 171.5 94 165 94C158.9 94 154 89.1 154 83V74Z"
        fill="#FFFFFF"
      />

      {/* Top badge */}
      <g transform="translate(92 14)">
        <rect width="42" height="42" rx="12" fill="#FFFFFF" stroke="#E4EBF5" strokeWidth="2" />
        <path
          d="M21 12C15.5 15 13 21 15.5 27C19 29 24.5 27.5 27.5 22.5C29 19 26 14 21 12Z"
          fill="#22C55E"
        />
        <path d="M16 27L24 18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Bottom-right chart badge */}
      <g transform="translate(154 114)">
        <rect width="44" height="44" rx="12" fill="#FFFFFF" stroke="#E4EBF5" strokeWidth="2" />
        <rect x="11" y="24" width="5" height="10" rx="2.5" fill="#93C5FD" />
        <rect x="19" y="18" width="5" height="16" rx="2.5" fill="#2563EB" />
        <rect x="27" y="12" width="5" height="22" rx="2.5" fill="#1D4ED8" />
      </g>
    </svg>
  );
}

/** Soft 3D cobalt user silhouettes + gift box for Refer & Earn hero. */
export function ReferralIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 150"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[230px] drop-shadow-[0_14px_24px_rgba(29,78,216,0.16)] ${className}`}
    >
      <defs>
        <linearGradient id="refBlueGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>

      {/* Background user */}
      <circle cx="96" cy="54" r="14" fill="#DBEAFE" />
      <path d="M74 96C74 82 84 72 96 72C108 72 118 82 118 96V102H74V96Z" fill="#DBEAFE" />

      {/* Foreground user */}
      <circle cx="52" cy="64" r="17" fill="url(#refBlueGrad)" />
      <path d="M24 114C24 96 36 84 52 84C68 84 80 96 80 114V120H24V114Z" fill="url(#refBlueGrad)" />

      {/* Curved referral arrow */}
      <path
        d="M116 42C136 28 160 32 174 48"
        stroke="#3B82F6"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M164 50L176 50L174 38"
        stroke="#3B82F6"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Gift box */}
      <rect x="172" y="68" width="60" height="52" rx="12" fill="url(#refBlueGrad)" />
      <rect x="166" y="54" width="72" height="18" rx="7" fill="#60A5FA" />
      <rect x="197" y="54" width="10" height="66" rx="2" fill="#93C5FD" />
      {/* Bow */}
      <path d="M202 54C194 42 182 44 184 54H202Z" fill="#3B82F6" />
      <path d="M202 54C210 42 222 44 220 54H202Z" fill="#2563EB" />
      {/* Sparkles */}
      <path
        d="M236 44L244 36M242 62L252 60"
        stroke="#2563EB"
        strokeOpacity="0.7"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Soft 3D royal-blue wallet with floating gold rupee coins for Wallet hero. */
export function WalletIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[210px] drop-shadow-[0_16px_28px_rgba(15,23,42,0.22)] ${className}`}
    >
      <defs>
        <linearGradient
          id="walletBodyGrad"
          x1="54"
          y1="42"
          x2="184"
          y2="136"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
        <linearGradient id="coinGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Top coin */}
      <circle cx="96" cy="36" r="21" fill="url(#coinGrad)" stroke="#FEF3C7" strokeWidth="3" />
      <text x="96" y="43" textAnchor="middle" fill="#92400E" fontSize="20" fontWeight="800">
        ₹
      </text>

      {/* Wallet back flap & body */}
      <rect x="64" y="42" width="112" height="82" rx="22" fill="#93C5FD" />
      <rect x="54" y="52" width="124" height="82" rx="22" fill="url(#walletBodyGrad)" />
      {/* Wallet clasp */}
      <rect x="138" y="80" width="46" height="28" rx="14" fill="#60A5FA" />
      <circle cx="152" cy="94" r="6" fill="#FFFFFF" />

      {/* Left floating coin */}
      <circle cx="44" cy="112" r="18" fill="url(#coinGrad)" stroke="#FEF3C7" strokeWidth="2.5" />
      <text x="44" y="118" textAnchor="middle" fill="#92400E" fontSize="16" fontWeight="800">
        ₹
      </text>

      {/* Right floating coin */}
      <circle cx="186" cy="120" r="22" fill="url(#coinGrad)" stroke="#FEF3C7" strokeWidth="3" />
      <text x="186" y="127" textAnchor="middle" fill="#92400E" fontSize="20" fontWeight="800">
        ₹
      </text>

      {/* Sparkles */}
      <path
        d="M214 58L226 52M216 74L228 76M42 66L32 58"
        stroke="#FFFFFF"
        strokeOpacity="0.85"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
