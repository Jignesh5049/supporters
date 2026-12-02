-- A forfeiture writes off a balance when an account is deleted, so it is always a debit. It is its
-- own migration because the enum value it names was added by the previous one, and PostgreSQL does
-- not allow a new enum value to be used in the transaction that adds it.
ALTER TABLE "wallet_ledger" DROP CONSTRAINT "wallet_ledger_amount_sign";
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_amount_sign" CHECK (
  amount_paise <> 0 AND (
    (type IN ('referral_reward', 'bonus') AND amount_paise > 0) OR
    (type IN ('withdrawal', 'forfeiture') AND amount_paise < 0) OR
    type = 'reversal'
  )
);
