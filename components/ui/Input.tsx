import { forwardRef, type InputHTMLAttributes } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', label, error, id, ...props },
  ref
) {
  const inputId = id || props.name;

  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="block text-caption font-medium text-muted mb-ds-2">
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={`glass-field h-10 px-ds-3 text-body text-foreground placeholder:text-subtle outline-none [color-scheme:dark] focus:shadow-ds-focus ${
          error ? 'border-danger/70' : ''
        } ${className}`}
        {...props}
      />
      {error ? <p className="mt-ds-2 text-caption text-danger">{error}</p> : null}
    </div>
  );
});
