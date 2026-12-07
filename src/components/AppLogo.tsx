interface AppLogoProps {
  className?: string;
}

/**
 * Emblema minimalista de Nuestros Gastos: corazón rodeando el símbolo del euro.
 */
export function AppLogo({ className = 'h-6 w-6' }: AppLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Corazón minimalista */}
      <path
        d="M32 51C32 51 10.5 37.8 10.5 23.6C10.5 16.5 16 11.5 22.3 11.5C26.7 11.5 30.1 14 32 17.5C33.9 14 37.3 11.5 41.7 11.5C48 11.5 53.5 16.5 53.5 23.6C53.5 37.8 32 51 32 51Z"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Símbolo del euro centrado en el corazón */}
      <path
        d="M38.2 23.7C36.9 22.4 35.1 21.7 33.1 21.7C28.8 21.7 25.7 25 25.7 29.4C25.7 33.8 28.8 37.1 33.1 37.1C35.1 37.1 36.9 36.4 38.2 35.1"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M23.2 27.6H34.2"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M23.2 31.3H32.8"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
