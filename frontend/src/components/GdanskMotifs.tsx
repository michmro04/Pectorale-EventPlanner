interface MotifProps {
  className?: string
}

/** Herb Gdańska (korona i dwa krzyże) podtrzymywany przez dwa heraldyczne lwy */
export function GdanskCoatOfArms({ className = 'h-16 w-auto' }: MotifProps) {
  return (
    <svg
      viewBox="0 0 220 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Lewy lew trzymający tarczę */}
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M68 88C54 86 43 76 42 62C41 51 47 43 44 33C42 27 36 25 33 29C30 33 34 39 39 39" />
        <path d="M56 44C49 41 47 31 53 26C58 22 66 25 67 32C68 37 64 41 60 43" />
        <path d="M64 47L78 42" />
        <path d="M63 60L78 57" />
        <path d="M55 77L48 97H60" />
        <path d="M67 82L68 97H77" />
        {/* Grzywa */}
        <path d="M51 31C47 34 47 40 52 43" strokeOpacity="0.7" />
      </g>

      {/* Prawy lew trzymający tarczę */}
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M152 88C166 86 177 76 178 62C179 51 173 43 176 33C178 27 184 25 187 29C190 33 186 39 181 39" />
        <path d="M164 44C171 41 173 31 167 26C162 22 154 25 153 32C152 37 156 41 160 43" />
        <path d="M156 47L142 42" />
        <path d="M157 60L142 57" />
        <path d="M165 77L172 97H160" />
        <path d="M153 82L152 97H143" />
        {/* Grzywa */}
        <path d="M169 31C173 34 173 40 168 43" strokeOpacity="0.7" />
      </g>

      {/* Tarcza herbowa Gdańska */}
      <path
        d="M80 28H140V64C140 82 124 94 110 100C96 94 80 82 80 64V28Z"
        fill="var(--theme-accent)"
        stroke="var(--theme-gold)"
        strokeWidth="2.6"
      />
      <path
        d="M84 32H136V63C136 78 122 89 110 95C98 89 84 78 84 63V32Z"
        stroke="#F6E6C8"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />

      {/* Korona w tarczy */}
      <path
        d="M97 45L100 37L105 42L110 35L115 42L120 37L123 45H97Z"
        fill="#F4D58D"
        stroke="#F4D58D"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="97" y="46.5" width="26" height="2.6" rx="1" fill="#F4D58D" />

      {/* Górny krzyż kawalerski */}
      <path
        d="M108 53H112L111.2 58H116.5V62L111.2 61.2L112 66.5H108L108.8 61.2L103.5 62V58L108.8 58.8L108 53Z"
        fill="#FFFDF9"
      />

      {/* Dolny krzyż kawalerski */}
      <path
        d="M108 71H112L111.2 76H116.5V80L111.2 79.2L112 84.5H108L108.8 79.2L103.5 80V76L108.8 76.8L108 71Z"
        fill="#FFFDF9"
      />

      {/* Wstęga na dole */}
      <path
        d="M64 104C82 110 138 110 156 104"
        stroke="var(--theme-gold)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="110" cy="108" r="2.2" fill="var(--theme-gold)" />
    </svg>
  )
}

/** Trójząb Neptuna na fali */
export function NeptuneTridentIcon({ className = 'h-5 w-5' }: MotifProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2V22M12 2L9.5 5M12 2L14.5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 5V10C6 12.5 8.5 14 12 14C15.5 14 18 12.5 18 10V5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4.5 7L6 5L7.5 7M16.5 7L18 5L19.5 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 18.5C9.5 17.5 10.5 19.5 12 18.5C13.5 17.5 14.5 19.5 16 18.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Sylwetka Gdańskiego Żurawia nad Motławą */
export function GdanskCraneIcon({ className = 'h-6 w-6' }: MotifProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Dwie baszty ceglane */}
      <path
        d="M5 23V11L8.5 7L12 11V23M16 23V11L19.5 7L23 11V23"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Drewniany wykusz wyciągu */}
      <path
        d="M11 8L14 4L17 8V18H11V8Z"
        fill="var(--theme-accent-soft)"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Woda Motławy */}
      <path
        d="M3 23.5H25"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Róża wiatrów / kompas hanzeatycki */
export function HanseaticCompassIcon({ className = 'h-5 w-5' }: MotifProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      <path
        d="M12 3.5L14.2 9.8L20.5 12L14.2 14.2L12 20.5L9.8 14.2L3.5 12L9.8 9.8L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}

/** Ozdobny separator z krzyżykiem gdańskim */
export function HanseaticDivider({ className = 'my-3 w-full' }: MotifProps) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[var(--theme-gold)] to-transparent opacity-60" />
      <svg viewBox="0 0 20 20" className="h-4 w-4 text-[var(--theme-gold)]" fill="currentColor">
        <path d="M8.5 2H11.5L10.9 7.8H18V12.2H10.9L11.5 18H8.5L9.1 12.2H2V7.8H9.1L8.5 2Z" />
      </svg>
      <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[var(--theme-gold)] to-transparent opacity-60" />
    </div>
  )
}