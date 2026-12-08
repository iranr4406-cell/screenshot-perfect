import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck } from 'lucide-react';

type AuthMode = 'signin' | 'signup';

export function SignIn() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Your password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });

        if (signUpError) throw signUpError;

        if (!data.session) {
          setMessage('Account created! Check your email for a confirmation link, then come back here to sign in.');
        } else {
          setMessage('Your account is ready. Opening your MoneyHub workspace…');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) throw signInError;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
  }

  return (
    <div className="grid gap-5">
      <p>Your accounts, your money. Sign in to your private MoneyHub workspace.</p>

      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-1">
        <Button
          type="button"
          size="sm"
          variant={mode === 'signin' ? 'default' : 'ghost'}
          onClick={() => changeMode('signin')}
          disabled={busy}
        >
          Sign in
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'signup' ? 'default' : 'ghost'}
          onClick={() => changeMode('signup')}
          disabled={busy}
        >
          Create account
        </Button>
      </div>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 text-sm font-medium">
          Email address
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={busy}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Password
          <Input
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
            disabled={busy}
          />
        </label>

        {mode === 'signup' && (
          <label className="grid gap-2 text-sm font-medium">
            Confirm password
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={6}
              required
              disabled={busy}
            />
          </label>
        )}

        <Button type="submit" size="lg" disabled={busy || !email.trim() || !password}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in to MoneyHub' : 'Create your account'}
        </Button>
      </form>

      {error && <p role="alert" className="error-text">{error}</p>}
      {message && <p role="status" className="text-sm text-success">{message}</p>}

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-success" />
        Private by default. Always yours.
      </div>
    </div>
  );
}
