-- Selera Lemuni Cafe — M-CORE expense journals paid from Maybank (SLC tenant only). STATUS: NOT APPLIED — apply only after "OK SQL".
-- 1) New mapping slc_exp_paid_from -> 1100; _slc_journal_sync_expense credits it (fallback 'cash'). Mapping 'cash' (customer
--    cash payments -> 1000) is not touched.
-- 2) Existing SLC expense journals: their 1000 lines ([exp:] Cr, [rev:] Dr) move to 1100 in place (same entry / ref_no /
--    amounts / tags; no new journal, so no notification). Old account per line backed up in slc_backup.coa_20261205_lines.
-- 3) current_balance of 1000 + 1100 recomputed (trg_update_account_balance is INSERT/DELETE only). normal_balance NOT changed.
-- 4) Check: _slc_journal_backfill must create 0 new entries (all unchanged), else the whole migration aborts.
-- P&L is unchanged (only asset lines move). Other tenants are not touched.
BEGIN;

-- ---------- 0) guard: expected live state (aborts, nothing changed) ----------
DO $guard$
declare
  v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  d text; v_cnt int;
begin
  if to_regclass('slc_backup.coa_20261205_lines') is not null
     or exists (select 1 from public.default_account_mappings where tenant_id = v_tid and mapping_key = 'slc_exp_paid_from') then
    raise exception 'COA fix already applied (slc_exp_paid_from / slc_backup.coa_20261205_lines exists)';
  end if;
  if to_regprocedure('public._slc_journal_sync_expense(uuid,uuid)') is null then
    raise exception 'Fix C (SLC journals) is not applied';
  end if;
  d := pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure);
  v_cnt := (length(d) - length(replace(d, $q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$, '')))
           / length($q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$);
  if v_cnt <> 1 then raise exception '_slc_journal_sync_expense is not the expected fix-C version'; end if;
  -- balance trigger must be the audited one: AFTER INSERT OR DELETE, sign from normal_balance (UPDATE does not move balances)
  if (select count(*) from pg_trigger tg join pg_proc pr on pr.oid = tg.tgfoid
       where tg.tgrelid = 'public.journal_lines'::regclass and not tg.tgisinternal and tg.tgname = 'trg_update_account_balance'
         and pg_get_triggerdef(tg.oid) like '%AFTER INSERT OR DELETE ON public.journal_lines FOR EACH ROW EXECUTE FUNCTION update_account_balance()'
         and pr.prosrc ~* 'normal_balance\s*=\s*''debit''' and pr.prosrc ~* 'current_balance\s*=\s*current_balance\s*\+\s*v_net'
         and pr.prosrc ~* 'current_balance\s*=\s*current_balance\s*-\s*v_net') <> 1 then
    raise exception 'trg_update_account_balance / update_account_balance() differ from the audited definition';
  end if;
  if (select count(*) from pg_trigger tg where tg.tgrelid = 'public.journal_lines'::regclass and not tg.tgisinternal) <> 1 then
    raise exception 'journal_lines has triggers other than trg_update_account_balance';
  end if;
  if (select count(*) from public.chart_of_accounts c where c.tenant_id = v_tid and c.deleted_at is null and c.account_type = 'asset' and c.code in ('1000', '1100')) <> 2 then
    raise exception 'SLC accounts 1000 / 1100 (asset) required';
  end if;
end $guard$;

-- ---------- 1) backups (schema slc_backup, no API access) ----------
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;

-- expense / reversal lines currently on 1000 (Cr for expenses, Dr for reversals) -> moved to 1100 below
create table slc_backup.coa_20261205_lines as
  select jl.id as line_id, jl.entry_id, jl.account_id as old_account_id, jl.debit_amt, jl.credit_amt, jl.description, now() as backed_up_at
    from public.journal_lines jl
    join public.journal_entries je on je.id = jl.entry_id
    join public.chart_of_accounts ca on ca.id = jl.account_id
   where je.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and jl.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
     and je.source_table = 'slc_expenses' and ca.code = '1000'
     and jl.description ~ '\[(exp|rev):[0-9a-f-]{36}\]$';
create table slc_backup.coa_20261205_accounts as
  select c.id, c.code, c.account_type, c.normal_balance, c.current_balance, now() as backed_up_at
    from public.chart_of_accounts c where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code in ('1000', '1100');
create table slc_backup.coa_20261205_fn as
  select 'public._slc_journal_sync_expense(uuid,uuid)'::text as fn,
         pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure) as def, now() as backed_up_at;
revoke all on slc_backup.coa_20261205_lines, slc_backup.coa_20261205_accounts, slc_backup.coa_20261205_fn from public, anon, authenticated;

-- ---------- 2) mapping: SLC expenses are paid from Maybank (customer cash payments keep 'cash' -> 1000) ----------
insert into public.default_account_mappings (tenant_id, mapping_key, account_id)
select c.tenant_id, 'slc_exp_paid_from', c.id from public.chart_of_accounts c
 where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code = '1100' and c.deleted_at is null
on conflict (tenant_id, mapping_key) do update set account_id = excluded.account_id;

-- ---------- 3) expense journal credits the 'slc_exp_paid_from' account (fallback 'cash') ----------
DO $fn$
declare d text;
begin
  d := pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure);
  d := replace(d, $q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$,
                  $q$v_cash := public._slc_jnl_acct(p_tid, 'slc_exp_paid_from', 'cash');   -- 2026-12-05: paid from Maybank$q$);
  execute d;
end $fn$;

-- ---------- 4) existing expense / reversal lines: account 1000 -> 1100 (same entry, ref, amounts, tags) ----------
update public.journal_lines jl set account_id = (select c.id from public.chart_of_accounts c
                                                  where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code = '1100' and c.deleted_at is null)
  from slc_backup.coa_20261205_lines b
 where jl.id = b.line_id and jl.account_id = b.old_account_id;

-- ---------- 5) recompute current_balance of 1000 + 1100 (trg_update_account_balance is INSERT/DELETE only) ----------
-- same rule as update_account_balance(): every line of the account, existing normal_balance (not changed here)
update public.chart_of_accounts c
   set current_balance = x.bal
  from (select c2.id, coalesce(sum(case when c2.normal_balance = 'debit' then jl.debit_amt - jl.credit_amt
                                        else jl.credit_amt - jl.debit_amt end), 0) as bal
          from public.chart_of_accounts c2 left join public.journal_lines jl on jl.account_id = c2.id
         where c2.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c2.code in ('1000', '1100') group by c2.id) x
 where c.id = x.id and c.current_balance is distinct from x.bal;

-- ---------- 6) check: backfill finds every SLC journal already correct (0 new entries), else abort ----------
DO $check$
declare v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc'; n0 bigint; n1 bigint; r jsonb;
begin
  select count(*) into n0 from public.journal_entries where tenant_id = v_tid;
  r := public._slc_journal_backfill(v_tid);
  select count(*) into n1 from public.journal_entries where tenant_id = v_tid;
  if n1 <> n0 or (r->'expenses') ? 'posted' or (r->'expenses') ? 'reposted' or (r->'expenses') ? 'reversed'
     or (r->'payments') ? 'posted' or exists (select 1 from jsonb_object_keys(coalesce(r->'expenses', '{}'::jsonb) || coalesce(r->'payments', '{}'::jsonb)) k where k = 'error') then
    raise exception 'COA fix check failed: backfill changed journals (% -> % entries): %', n0, n1, r;
  end if;
  raise notice 'COA fix: backfill check OK, 0 new entries: %', r;
end $check$;

COMMIT;
