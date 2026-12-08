CREATE TYPE public.account_platform AS ENUM ('cash_app','venmo','paypal','bank','other');
CREATE TYPE public.balance_source AS ENUM ('manual','synced');
CREATE TYPE public.txn_direction AS ENUM ('income','expense');
CREATE TYPE public.txn_source AS ENUM ('manual','imported','synced');

CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  platform public.account_platform NOT NULL,
  institution text CHECK (institution IS NULL OR char_length(institution) <= 80),
  balance numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
  color text NOT NULL DEFAULT 'violet' CHECK (char_length(color) <= 20),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  balance_source public.balance_source NOT NULL DEFAULT 'manual',
  balance_updated_at timestamptz NOT NULL DEFAULT now(),
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accounts_user_idx ON public.accounts(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own accounts select" ON public.accounts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own accounts insert" ON public.accounts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own accounts update" ON public.accounts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own accounts delete" ON public.accounts FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  direction public.txn_direction NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  occurred_on date NOT NULL DEFAULT current_date,
  counterparty text CHECK (counterparty IS NULL OR char_length(counterparty) <= 120),
  description text CHECK (description IS NULL OR char_length(description) <= 300),
  category text NOT NULL DEFAULT 'Other' CHECK (char_length(category) BETWEEN 1 AND 40),
  source public.txn_source NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transactions_user_date_idx ON public.transactions(user_id, occurred_on DESC);
CREATE INDEX transactions_account_idx ON public.transactions(account_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own txns select" ON public.transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own txns insert" ON public.transactions FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.accounts a WHERE a.id = account_id AND a.user_id = auth.uid()));
CREATE POLICY "Own txns update" ON public.transactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (
  auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.accounts a WHERE a.id = account_id AND a.user_id = auth.uid()));
CREATE POLICY "Own txns delete" ON public.transactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications(user_id, created_at DESC);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own notifications select" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own notifications update" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own notifications delete" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Protect sync provenance and timestamps
CREATE OR REPLACE FUNCTION public.guard_account_write()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('service_role','postgres','supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.balance_source := 'manual';
      NEW.last_synced_at := NULL;
    ELSE
      NEW.balance_source := OLD.balance_source;
      NEW.last_synced_at := OLD.last_synced_at;
      NEW.user_id := OLD.user_id;
      IF OLD.balance_source = 'synced' AND NEW.balance IS DISTINCT FROM OLD.balance THEN
        RAISE EXCEPTION 'Synced balances cannot be edited manually';
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'INSERT' OR NEW.balance IS DISTINCT FROM OLD.balance THEN
    NEW.balance_updated_at := now();
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER accounts_guard BEFORE INSERT OR UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION public.guard_account_write();

CREATE OR REPLACE FUNCTION public.guard_txn_write()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('service_role','postgres','supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.source = 'synced' THEN NEW.source := 'manual'; END IF;
    ELSE
      NEW.source := OLD.source;
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER transactions_guard BEFORE INSERT OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_txn_write();

-- Notifications
CREATE OR REPLACE FUNCTION public.notify_account_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications(user_id, kind, title, body)
    VALUES (NEW.user_id, 'account', 'Account added', NEW.name || ' was added with a balance of ' || to_char(NEW.balance, 'FM999,999,999,990.00') || ' ' || NEW.currency || '.');
  ELSIF NEW.balance IS DISTINCT FROM OLD.balance THEN
    INSERT INTO public.notifications(user_id, kind, title, body)
    VALUES (NEW.user_id, 'balance', 'Balance updated', NEW.name || ' changed from ' || to_char(OLD.balance, 'FM999,999,999,990.00') || ' to ' || to_char(NEW.balance, 'FM999,999,999,990.00') || ' ' || NEW.currency || '.');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER accounts_notify AFTER INSERT OR UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION public.notify_account_change();

CREATE OR REPLACE FUNCTION public.notify_large_txn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE acct_name text;
BEGIN
  IF NEW.source = 'manual' AND NEW.amount >= 500 THEN
    SELECT name INTO acct_name FROM public.accounts WHERE id = NEW.account_id;
    INSERT INTO public.notifications(user_id, kind, title, body)
    VALUES (NEW.user_id, 'large_txn',
      CASE WHEN NEW.direction = 'income' THEN 'Large deposit recorded' ELSE 'Large payment recorded' END,
      to_char(NEW.amount, 'FM999,999,999,990.00') || ' ' || CASE WHEN NEW.direction='income' THEN 'received in ' ELSE 'sent from ' END || coalesce(acct_name,'an account') || coalesce(' — ' || NEW.counterparty, '') || '.');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER transactions_notify AFTER INSERT ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.notify_large_txn();

REVOKE EXECUTE ON FUNCTION public.notify_account_change() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_large_txn() FROM public, anon, authenticated;