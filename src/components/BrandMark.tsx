import React from 'react';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-8 h-8',
  inverted = false,
}) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="36"
        height="36"
        rx="8"
        fill={inverted ? '#3478F6' : '#142B4A'}
      />
      <path
        d="M9 27V14.5L18 8.5L27 14.5V27H21.5V19.5H14.5V27H9Z"
        fill="#FFFFFF"
      />
      <rect
        x="16.25"
        y="21.5"
        width="3.5"
        height="5.5"
        rx="0.5"
        fill={inverted ? '#142B4A' : '#3478F6'}
      />
    </svg>
  );
};
