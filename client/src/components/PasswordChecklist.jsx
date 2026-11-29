import { Check, X } from 'lucide-react';
import { PASSWORD_RULES, getPasswordStrength } from '../utils/validation.js';

// Live password rules + strength meter (shown on the Register page)
export default function PasswordChecklist({ password }) {
  const strength = getPasswordStrength(password);

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= strength.score ? strength.bar : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
        <span className={`w-12 text-right text-xs font-medium ${strength.text}`}>{strength.label}</span>
      </div>

      <ul className="grid gap-1 sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <li
              key={rule.id}
              className={`flex items-center gap-1.5 text-xs ${
                ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {ok ? <Check size={14} /> : <X size={14} />}
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}