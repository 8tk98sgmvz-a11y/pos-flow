import { forwardRef, type InputHTMLAttributes } from 'react';

export const PosInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function PosInput({ className = '', ...props }, ref) {
    return (
      <input
        ref={ref}
        className={`h-10 w-full rounded-xl border border-[#E3E3E3] bg-white px-3 text-[13px] text-[#1A1A1A] outline-none placeholder:text-[#616161] focus:border-[#1A1A1A] ${className}`}
        {...props}
      />
    );
  }
);
