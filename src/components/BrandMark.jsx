export default function BrandMark({ className = 'h-5 w-5' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3.5 6.5c2.9-.8 5.8-.2 8.5 1.8v11c-2.7-2-5.6-2.6-8.5-1.8z" />
      <path d="M20.5 6.5c-2.9-.8-5.8-.2-8.5 1.8v11c2.7-2 5.6-2.6 8.5-1.8z" />
      <path d="m14.5 4.5 1.8-1.8 4.8 4.8-1.8 1.8" />
      <path d="m13.7 5.3 4.8 4.8" />
    </svg>
  );
}
