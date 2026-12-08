import '../moneyhub-home.css';
import { PlaidConnect } from '@/components/moneyhub/plaid-connect';
import { createFileRoute } from '@tanstack/react-router';
import { Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { AuthProvider } from '@/components/moneyhub/auth-context';
import { MoneyHubShell } from '@/components/moneyhub/shell';
import { AccountCards, Stats, TransactionTable } from '@/components/moneyhub/financial-ui';
import { WorkspaceProvider, useWorkspace } from '@/components/moneyhub/workspace-context';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'MoneyHub Ã¢ÂÂ Your money, together' },
      { name: 'description', content: 'One private place to organize your Cash App, Venmo, PayPal, bank accounts, and transactions.' },
      { property: 'og:title', content: 'MoneyHub Ã¢ÂÂ Your money, together' },
      { property: 'og:description', content: 'One private place for your finances.' },
      { property: 'og:type', content: 'website' },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <MoneyHubShell>
          <Dashboard />
        </MoneyHubShell>
      </WorkspaceProvider>
    </AuthProvider>
  );
}

function Dashboard() {
  const { accounts, transactions, loading, error, addAccount, addTransaction } = useWorkspace();

  return (
    <div className="page-content">
      <section className="page-heading">
        <div>
          <div className="eyebrow"><Sparkles /> YOUR PERSONAL FINANCE WORKSPACE</div>
          <h1>Your money, <span>together.</span></h1>
          <p>See your accounts and activity in one clear place.</p>
        </div>
        <div className="heading-actions">
          <Button variant="outline" onClick={() => addTransaction()}><Plus /> Record transaction</Button>
          <Button onClick={() => addAccount()}><Plus /> Add account</Button>
        </div>
      </section>

      <PlaidConnect />

      <section className="content-section">
        <div className="section-head">
          <div><h2>Connect your accounts</h2><p>Choose a service to add to your MoneyHub dashboard.</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { id: "cash_app" as const, name: "Cash App", detail: "Add your balance manually", note: "Automatic sync is not configured." },
            { id: "venmo" as const, name: "Venmo", detail: "Add your balance manually", note: "Automatic sync is not configured." },
            { id: "paypal" as const, name: "PayPal", detail: "Add your balance manually", note: "Official PayPal authorization is not configured yet." },
            { id: "other" as const, name: "Other account", detail: "Track another account", note: "Enter a name and balance yourself." },
          ].map((service) => (
            <div key={service.id} className="panel p-4 flex flex-col gap-2">
              <div className="font-semibold">{service.name}</div>
              <p className="text-sm text-muted-foreground">{service.detail}</p>
              <p className="text-xs text-muted-foreground">{service.note}</p>
              {(service.id === "cash_app" || service.id === "venmo") && (
                <a
                  className="mt-1 inline-flex min-h-9 items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                  href={service.id === "cash_app" ? "https://cash.app/login" : "https://account.venmo.com/sign-in"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Sign in on {service.name}
                </a>
              )}
              <Button className="mt-auto" variant="outline" size="sm" onClick={() => addAccount(service.id)}>Add to MoneyHub</Button>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">Sign in only on the official Cash App or Venmo website. These links do not import balances or transactions; use Add to MoneyHub to track them manually. Never enter payment-service passwords into MoneyHub.</p>
      </section>

      {error && <div className="panel p-4 text-sm text-destructive" role="alert">We couldn't load your financial workspace. Please refresh and try again.</div>}

      {loading ? (
        <div className="panel p-8 text-center text-muted-foreground">Loading your MoneyHubÃ¢ÂÂ¦</div>
      ) : (
        <>
          <Stats accounts={accounts} transactions={transactions} />
          <section className="content-section">
            <div className="section-head">
              <div><h2>Your accounts</h2><p>Cash App, Venmo, PayPal, banks, and more.</p></div>
              <Button variant="ghost" size="sm" onClick={() => addAccount()}><Plus /> Add account</Button>
            </div>
            <AccountCards preview />
          </section>
          <section className="content-section">
            <div className="section-head">
              <div><h2>Recent activity</h2><p>Your latest recorded money in and money out.</p></div>
              <Button variant="ghost" size="sm" onClick={() => addTransaction()}><Plus /> Add transaction</Button>
            </div>
            <TransactionTable transactions={transactions.slice(0, 6)} compact />
          </section>
          {!accounts.length && (
            <section className="empty-start panel">
              <div className="empty-start-icon"><ShieldCheck /></div>
              <div><h2>Start with your first account</h2><p>Add your current balance manually. MoneyHub won't ask for your payment-account password.</p></div>
              <Button onClick={() => addAccount()}><Plus /> Add my first account</Button>
            </section>
          )}
          <div className="privacy-note"><ShieldCheck /><span>Private by design ÃÂ· Balances are manually entered unless an authorized connection is added.</span></div>
        </>
      )}
    </div>
  );
}
