import React, { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';

interface PinPadProps {
  title: string;
  subtitle: string;
  showBiometric?: boolean;
  onBiometricUnlock?: () => void;
  onComplete: (pin: string) => void;
  errorText?: string | null;
}

export const PinPadPanel: React.FC<PinPadProps> = ({
  title,
  subtitle,
  showBiometric = false,
  onBiometricUnlock,
  onComplete,
  errorText,
}) => {
  const [digits, setDigits] = useState('');

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      setTimeout(() => {
        onComplete(next);
        setDigits('');
      }, 120);
    }
  };

  const handleBackspace = () => setDigits((prev) => prev.slice(0, -1));

  return (
    <div className="flex flex-col items-center justify-center max-w-xs mx-auto py-8 px-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-[var(--np-primary-container)] text-[var(--np-on-primary-container)] flex items-center justify-center mb-4">
        <Lock className="w-7 h-7" />
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-[var(--np-on-surface-variant)] mt-1">{subtitle}</p>

      <div className="flex items-center justify-center gap-4 my-6" aria-label="PIN dots">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
              idx < digits.length
                ? 'bg-[var(--np-primary)] border-[var(--np-primary)] scale-110'
                : 'border-[var(--np-outline)]'
            }`}
          />
        ))}
      </div>

      {errorText && (
        <div className="text-xs font-medium text-[var(--np-error)] mb-4">{errorText}</div>
      )}

      <div className="grid grid-cols-3 gap-3 w-full">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => handleDigit(num)}
            className="h-14 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container-high)] text-lg font-semibold font-mono-tabular transition-colors"
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={!showBiometric || !onBiometricUnlock}
          onClick={onBiometricUnlock}
          className="h-14 rounded-2xl flex items-center justify-center text-[var(--np-primary)] hover:bg-[var(--np-surface-container-high)] disabled:opacity-0"
          aria-label="Unlock with biometrics"
        >
          <Fingerprint className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="h-14 rounded-2xl bg-[var(--np-surface-container-low)] hover:bg-[var(--np-surface-container-high)] text-lg font-semibold font-mono-tabular transition-colors"
        >
          0
        </button>

        <button
          type="button"
          onClick={handleBackspace}
          className="h-14 rounded-2xl flex items-center justify-center text-[var(--np-on-surface-variant)] hover:bg-[var(--np-surface-container-high)]"
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
