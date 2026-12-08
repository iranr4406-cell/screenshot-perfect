import { createFileRoute } from '@tanstack/react-router';
import { ArrowDownLeft, ArrowUpRight, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { AuthProvider } from '@/components/moneyhub/auth-context';
import { MoneyHubShell, PageFooter } from '@/components/moneyhub/shell';
import { AccountCards, Stats, TransactionTable } from '@/components/moneyhub/financial-ui';
import { WorkspaceProvider, useWorkspace } from '@/components/moneyhub/workspace-context';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'MoneyHub — Your money, together' },
      { name: 'description', content: 'One private place to organize your Cash App, Venmo, PayPal, bank accounts, and transactions.' },
      { property: 'og:title', content: 'MoneyHub — Your money, together' },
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
          <Button variant="outline" onClick={() => addTransaction()}>
            <Plus /> Record transaction
          </Button>
          <Button onClick={() => addAccount()}>
            <Plus /> Add account
          </Button>
        </div>
      </section>

      {error && (
        <div className="panel p-4 text-sm text-destructive" role="alert">
          We couldn't load your financial workspace. Please refresh and try again.
        </div>
      )}

      {loading ? (
        <div className="panel p-8 text-center text-muted-foreground">Loading your MoneyHub…</div>
      ) : (
        <>
          <Stats accounts={accounts} transactions={transactions} />

          <section className="content-section">
            <div className="section-head">
              <div>
                <h2>Your accounts</h2>
                <p>Cash App, Venmo, PayPal, banks, and more.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => addAccount()}>
                <Plus /> Add account
              </Button>
            </div>
            <AccountCards preview />
          </section>

          <section className="content-section">
            <div className="section-head">
              <div>
                <h2>Recent activity</h2>
                <p>Your latest recorded money in and money out.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => addTransaction()}>
                <Plus /> Add transaction
              </Button>
            </div>
            <TransactionTable transactions={transactions.slice(0, 6)} compact />
          </section>

          {!accounts.length && (
            <section className="empty-start panel">
              <div className="empty-start-icon"><ShieldCheck /></div>
              <div>
                <h2>Start with your first account</h2>
                <p>Add your current balance manually. MoneyHub won't ask for your payment-account password.</p>
              </div>
              <Button onClick={() => addAccount()}><Plus /> Add my first account</Button>
            </section>
          )}

          <div className="privacy-note">
            <ShieldCheck />
            <span>Private by design · Balances are manually entered unless an authorized connection is added.</span>
          </div>
        </>
      )}
      <PageFooter />
    </div>
  );
}
