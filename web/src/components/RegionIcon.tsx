import React from 'react';

interface RegionIconProps {
  slug: string;
  className?: string;
}

export const RegionIcon: React.FC<RegionIconProps> = ({ slug, className = 'h-9 w-9' }) => {
  switch (slug) {
    case 'kepala-dan-leher':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <path
            d="M20 5C12.5 5 8 10.4 8 17.2C8 21.8 10.1 25.1 12.6 27.3L13.3 32.5C13.5 34 14.8 35 16.3 35H23.7C25.2 35 26.5 34 26.7 32.5L27.4 27.3C29.9 25.1 32 21.8 32 17.2C32 10.4 27.5 5 20 5Z"
            fill="#2B5E5B"
          />
          <circle cx="15.2" cy="18.2" r="3" fill="#FAF9F5" />
          <circle cx="24.8" cy="18.2" r="3" fill="#FAF9F5" />
          <path d="M18.6 24.5L20 21.5L21.4 24.5H18.6Z" fill="#FAF9F5" />
          <path d="M16 30.2H24" stroke="#FAF9F5" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'toraks':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <path d="M20 7V31" stroke="#1E4B49" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16.5 10C11.5 10 9 13 9 17.5C9 22.5 11.2 27 14.5 29" stroke="#2F6663" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23.5 10C28.5 10 31 13 31 17.5C31 22.5 28.8 27 25.5 29" stroke="#2F6663" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16.5 14.5C12.5 14.5 11 16.8 11 19.5" stroke="#2F6663" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M23.5 14.5C27.5 14.5 29 16.8 29 19.5" stroke="#2F6663" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16.5 19.5C13 19.5 11.5 21.5 11.5 24" stroke="#2F6663" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M23.5 19.5C27 19.5 28.5 21.5 28.5 24" stroke="#2F6663" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16.5 24.2C14 24.2 12.8 26 12.8 28" stroke="#2F6663" strokeWidth="2" strokeLinecap="round" />
          <path d="M23.5 24.2C26 24.2 27.2 26 27.2 28" stroke="#2F6663" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'tulang-belakang':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <rect x="16" y="6" width="8" height="4.2" rx="1.8" fill="#2B5E5B" />
          <rect x="15" y="11.8" width="10" height="4.5" rx="2" fill="#2B5E5B" />
          <rect x="14.5" y="17.8" width="11" height="4.8" rx="2" fill="#2B5E5B" />
          <rect x="14" y="24.2" width="12" height="4.8" rx="2" fill="#2B5E5B" />
          <path d="M15.5 30.6H24.5L21.2 35.5C20.6 36.3 19.4 36.3 18.8 35.5L15.5 30.6Z" fill="#1E4B49" />
        </svg>
      );

    case 'ekstremitas-atas':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <path d="M11 10.5C15 8.5 22 9 27 11.5" stroke="#1E4B49" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M24 12L19.5 22.5L16 33.5" stroke="#2B5E5B" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24.5" cy="12" r="3" fill="#2B5E5B" />
          <circle cx="19.5" cy="22.5" r="2.2" fill="#1E4B49" />
        </svg>
      );

    case 'panggul':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <path
            d="M8.5 13C8 19.5 11.5 28 16 29.5C18.2 30.2 19.2 28.4 20 26.5C20.8 28.4 21.8 30.2 24 29.5C28.5 28 32 19.5 31.5 13C31 9.5 27.5 9 24.5 11.5C22.6 13.1 21.3 14.5 20 14.5C18.7 14.5 17.4 13.1 15.5 11.5C12.5 9 9 9.5 8.5 13Z"
            fill="#2B5E5B"
          />
          <circle cx="15" cy="22.5" r="2.7" fill="#FAF9F5" />
          <circle cx="25" cy="22.5" r="2.7" fill="#FAF9F5" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className}>
          <circle cx="25.5" cy="9.5" r="3.2" fill="#2B5E5B" />
          <path d="M24 11.5L17 22.5L15 34" stroke="#2B5E5B" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17" cy="22.5" r="2.5" fill="#1E4B49" />
        </svg>
      );
  }
};
