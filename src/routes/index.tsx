import '../moneyhub-home.css';
import { useEffect, useState, type FormEvent } from 'react';
import { PlaidConnect } from '@/components/moneyhub/plaid-connect';
import { createFileRoute } from '@tanstack/react-router';
import { Plus, ShieldCheck, Sparkles, CreditCard, Trash2 } from 'lucide-react';
import { AuthProvider } from '@/components/moneyhub/auth-context';
import { MoneyHubShell } from '@/components/moneyhub/shell';
import { AccountCards, Stats, TransactionTable } from '@/components/moneyhub/financial-ui';
import { WorkspaceProvider, useWorkspace } from '@/components/moneyhub/workspace-context';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'MoneyHub ÃÂ¢ÃÂÃÂ Your money, together' },
      { name: 'description', content: 'One private place to organize your Cash App, Venmo, PayPal, bank accounts, and transactions.' },
      { property: 'og:title', content: 'MoneyHub ÃÂ¢ÃÂÃÂ Your money, together' },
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

type SavedCard = { id: string; label: string; brand: string; last4: string; expiry: string };

function Dashboard() {
  const { accounts, transactions, loading, error, addAccount, addTransaction } = useWorkspace();
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [cardLabel, setCardLabel] = useState('');
  const [cardBrand, setCardBrand] = useState('Visa');
  const [cardLast4, setCardLast4] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('moneyhub-card-list');
      if (saved) setCards(JSON.parse(saved) as SavedCard[]);
    } catch { setCards([]); }
  }, []);

  function saveCards(next: SavedCard[]) {
    setCards(next);
    try { localStorage.setItem('moneyhub-card-list', JSON.stringify(next)); } catch { /* storage unavailable */ }
  }

  function addCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{4}$/.test(cardLast4)) return;
    saveCards([...cards, { id: String(Date.now()), label: cardLabel.trim() || cardBrand + ' card', brand: cardBrand, last4: cardLast4, expiry: cardExpiry }]);
    setCardLabel('');
    setCardLast4('');
    setCardExpiry('');
  }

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
          <div><h2>My cards</h2><p>Add a card label and its last four digits to keep track of it.</p></div>
        </div>
        <form className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={addCard}>
          <label className="grid gap-1 text-sm">Card name
            <input className="h-10 rounded-md border border-input bg-background px-3" value={cardLabel} onChange={e => setCardLabel(e.target.value)} placeholder="Everyday card" maxLength={40} />
          </label>
          <label className="grid gap-1 text-sm">Card network
            <select className="h-10 rounded-md border border-input bg-background px-3" value={cardBrand} onChange={e => setCardBrand(e.target.value)}>
              <option>Visa</option><option>Mastercard</option><option>American Express</option><option>Discover</option><option>Other</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">Last 4 digits
            <input className="h-10 rounded-md border border-input bg-background px-3" value={cardLast4} onChange={e => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} placeholder="1234" required />
          </label>
          <label className="grid gap-1 text-sm">Expiry (MM/YY)
            <input className="h-10 rounded-md border border-input bg-background px-3" value={cardExpiry} onChange={e => setCardExpiry(e.target.value.slice(0, 5))} placeholder="MM/YY" maxLength={5} />
          </label>
          <div className="sm:col-span-2 lg:col-span-4"><Button type="submit"><Plus /> Add card</Button></div>
        </form>
        {cards.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mt-3">
            {cards.map(card => (
              <div key={card.id} className="panel p-4 flex items-center gap-3">
                <div className="rounded-lg bg-muted p-3"><CreditCard /></div>
                <div className="min-w-0 flex-1"><div className="font-semibold">{card.label}</div><p className="text-sm text-muted-foreground">{card.brand} •••• {card.last4}{card.expiry ? ' · Exp ' + card.expiry : ''}</p></div>
                <Button type="button" variant="ghost" size="icon" aria-label={'Remove ' + card.label} onClick={() => saveCards(cards.filter(item => item.id !== card.id))}><Trash2 /></Button>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-muted-foreground">No cards added yet.</p>}
        <p className="mt-2 text-xs text-muted-foreground">For safety, MoneyHub stores only the card label, network, last four digits, and optional expiry on this browser. Do not enter a full card number, PIN, or CVV. This is a tracker, not a payment-card connection.</p>
      </section>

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
        <div className="panel p-8 text-center text-muted-foreground">Loading your MoneyHubÃÂ¢ÃÂÃÂ¦</div>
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
          <div className="privacy-note"><ShieldCheck /><span>Private by design ÃÂÃÂ· Balances are manually entered unless an authorized connection is added.</span></div>
        </>
      )}
    </div>
  );
}
