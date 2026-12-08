import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/auth/callback')({
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      const params = new URLSearchParams(window.location.search);
      const providerError = params.get('error_description') || params.get('error');

      if (providerError) {
        if (active) setError(providerError);
        return;
      }

      const code = params.get('code');
      if (!code) {
        if (active) setError('Google did not return a sign-in code. Please try again.');
        return;
      }

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (!active) return;

      if (exchangeError) {
        setError(exchangeError.message);
        return;
      }

      await navigate({ to: '/', replace: true });
    }

    void completeSignIn();

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center">
        {error ? (
          <>
            <h1 className="text-xl font-semibold">Sign-in couldn’t finish</h1>
            <p className="mt-3 text-sm text-muted-foreground">{error}</p>
            <a className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-primary-foreground" href="/auth">
              Back to sign in
            </a>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold">Finishing sign-in…</h1>
            <p className="mt-2 text-sm text-muted-foreground">Please wait while MoneyHub securely connects your account.</p>
          </>
        )}
      </div>
    </main>
  );
}
