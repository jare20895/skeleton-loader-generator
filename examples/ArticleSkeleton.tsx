export interface ArticleSkeletonProps {
  className?: string;
}

export function ArticleSkeleton(props: ArticleSkeletonProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" role="img" aria-label="Loading" width="300" height="200" preserveAspectRatio="xMidYMid meet" className={props.className}>
      <style>{"@keyframes skel-shimmer-193xvp7{from{transform:translateX(-300px)}to{transform:translateX(300px)}}.skel-shine-193xvp7{animation:skel-shimmer-193xvp7 1.5s linear infinite}@media (prefers-reduced-motion: reduce){.skel-shine-193xvp7{animation:none}}"}</style>
      <defs>
        <clipPath id="skel-clip-193xvp7">
          <rect x="0" y="0" width="210" height="16" rx="8" />
          <rect x="0" y="24" width="150" height="10" rx="5" />
          <rect x="0" y="50" width="300" height="10" rx="5" />
          <rect x="0" y="66" width="276" height="10" rx="5" />
          <rect x="0" y="82" width="291" height="10" rx="5" />
          <rect x="0" y="98" width="255" height="10" rx="5" />
          <rect x="0" y="114" width="282" height="10" rx="5" />
          <rect x="0" y="130" width="180" height="10" rx="5" />
        </clipPath>
        <linearGradient id="skel-grad-193xvp7" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#f9fafb" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f9fafb" stopOpacity="1" />
          <stop offset="1" stopColor="#f9fafb" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="#e5e7eb">
        <rect x="0" y="0" width="210" height="16" rx="8" />
        <rect x="0" y="24" width="150" height="10" rx="5" />
        <rect x="0" y="50" width="300" height="10" rx="5" />
        <rect x="0" y="66" width="276" height="10" rx="5" />
        <rect x="0" y="82" width="291" height="10" rx="5" />
        <rect x="0" y="98" width="255" height="10" rx="5" />
        <rect x="0" y="114" width="282" height="10" rx="5" />
        <rect x="0" y="130" width="180" height="10" rx="5" />
      </g>
      <g clipPath="url(#skel-clip-193xvp7)">
        <rect className="skel-shine-193xvp7" x="0" y="0" width="150" height="200" fill="url(#skel-grad-193xvp7)" transform="translate(-150 0)" />
      </g>
    </svg>
  );
}
