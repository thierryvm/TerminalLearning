import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { FIELD_CLASS } from './fieldStyles';
import { SuggestedPassword } from './SuggestedPassword';

type InputProps = React.ComponentProps<typeof Input>;

interface PasswordFieldProps
  extends Pick<InputProps, 'placeholder' | 'aria-label' | 'aria-invalid'> {
  ref?: React.Ref<HTMLInputElement>;
  id: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  onType: (password: string) => void;
  /** Written under the field, for a password being chosen. */
  rule?: string;
  /** Id of the message that says what is wrong, when there is one. */
  errorId?: string;
  /** Offers to suggest a password, and receives it. */
  onSuggest?: (password: string) => void;
  /** The form is being sent. */
  disabled?: boolean;
}

/** Why the password can be read: the visitor asked for it, or it has just been suggested. */
type Shown = 'no' | 'asked' | 'suggested';

/** A password box with its eye. The eye also rules the words written under a suggestion. */
export function PasswordField({ ref, id, value, onType, rule, errorId, onSuggest, disabled, ...input }: PasswordFieldProps) {
  const { password: t } = AUTH_COPY[useLocale()];
  const [shown, setShown] = useState<Shown>('no');
  const [leaving, setLeaving] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => field.current!, []);
  const visible = shown !== 'no' && !leaving && !disabled;

  // Sent as plain text, the browser could keep it with the ordinary answers,
  // and offer it to the next person on a shared computer. Refused at once, the
  // form gives it back as it was: it may not have been written down yet.
  useEffect(() => {
    const form = field.current?.form;
    const hide = () => {
      setLeaving(true);
      setTimeout(() => setLeaving(false));
    };
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);

  const type = (password: string) => {
    onType(password);
    // Shown for the suggestion only: what is typed instead is nobody's business.
    if (shown === 'suggested') setShown('no');
  };

  const suggest = (password: string) => {
    onSuggest?.(password);
    setShown((before) => (before === 'asked' ? before : 'suggested'));
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <Input
          {...input}
          ref={field}
          id={id}
          type={visible ? 'text' : 'password'}
          name="password"
          // Once readable it is ordinary text: no correction, and no spelling service either.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => type(e.target.value)}
          aria-describedby={[rule && `${id}-rule`, errorId].filter(Boolean).join(' ') || undefined}
          // Edge draws an eye of its own.
          className={`${FIELD_CLASS} pr-12 [&::-ms-reveal]:hidden`}
          required
        />
        <Button
          type="button"
          variant="tl-icon-ghost"
          size="icon-lg"
          disabled={disabled}
          onClick={() => setShown(visible ? 'no' : 'asked')}
          aria-label={visible ? t.hide : t.show}
          aria-controls={id}
          className="absolute right-0 top-0 rounded-lg focus-visible:ring-inset"
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </div>
      {rule && (
        <p id={`${id}-rule`} className="text-xs text-[var(--github-text-secondary)]">
          {rule}
        </p>
      )}
      {onSuggest && <SuggestedPassword value={value} visible={visible} onSuggest={suggest} disabled={disabled} />}
    </div>
  );
}
