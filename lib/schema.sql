-- ============================================================
-- AcademicLink Database Schema (Spec-Aligned)
-- ============================================================

-- ── Profiles ──────────────────────────────────────────

create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'researcher', 'verified_external')),
  credit_score integer not null default 100,
  xp_balance integer not null default 0,
  endorsement_id uuid,
  is_verified_student boolean not null default false,
  self_verified boolean not null default false,
  verification_proof_url text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on profiles for select using (true);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ── Surveys ───────────────────────────────────────────

create table if not exists surveys (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  schema jsonb not null default '[]',
  bounty_xp integer not null default 10,
  status text not null default 'draft' check (status in ('active', 'completed', 'draft')),
  max_responses integer,
  created_at timestamptz not null default now()
);

alter table surveys enable row level security;

create policy "Surveys are viewable by everyone"
  on surveys for select using (true);

create policy "Authenticated users can create surveys"
  on surveys for insert with check (auth.uid() = creator_id);

create policy "Creators can update own surveys"
  on surveys for update using (auth.uid() = creator_id);

-- ── Responses (答卷) ──────────────────────────────────

create table if not exists responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references surveys(id) on delete cascade,
  respondent_id uuid not null references profiles(id) on delete cascade,
  answers jsonb not null default '[]',
  time_spent integer not null default 0,
  tab_switch_count integer not null default 0,
  is_valid boolean not null default true,
  created_at timestamptz not null default now(),
  unique(survey_id, respondent_id)
);

alter table responses enable row level security;

create policy "Responses viewable by survey creator and respondent"
  on responses for select using (
    auth.uid() = respondent_id
    or auth.uid() in (select creator_id from surveys where id = survey_id)
  );

create policy "Authenticated users can submit responses"
  on responses for insert with check (auth.uid() = respondent_id);

-- ── Credit Ledger (积分流水) ──────────────────────────

create table if not exists credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  amount integer not null,
  transaction_type text not null check (transaction_type in ('earn', 'spend', 'penalty')),
  description text not null default '',
  reference_id uuid,
  created_at timestamptz not null default now()
);

alter table credit_ledger enable row level security;

create policy "Users can view own ledger entries"
  on credit_ledger for select using (auth.uid() = user_id);

create policy "System can insert ledger entries"
  on credit_ledger for insert with check (true);

-- ── Endorsements (引路人) ─────────────────────────────

create table if not exists endorsements (
  id uuid primary key default gen_random_uuid(),
  endorser_id uuid not null references profiles(id) on delete cascade,
  endorsee_email text not null,
  endorsee_id uuid references profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  invite_token text unique not null default gen_random_uuid()::text,
  proof_url text,
  relationship text not null default '',
  created_at timestamptz not null default now(),
  activated_at timestamptz
);

alter table endorsements enable row level security;

create policy "Users can view endorsements they are involved in"
  on endorsements for select using (
    auth.uid() = endorser_id or auth.uid() = endorsee_id
  );

create policy "Verified students can create endorsements"
  on endorsements for insert with check (
    auth.uid() = endorser_id
    and exists (select 1 from profiles where id = auth.uid() and is_verified_student = true)
  );

create policy "Endorser can update own endorsements"
  on endorsements for update using (auth.uid() = endorser_id);

-- ============================================================
-- RPC Functions
-- ============================================================

-- ── Atomic XP/Credit Update ───────────────────────────

create or replace function update_xp_and_credits(
  p_user_id uuid,
  p_xp_delta integer,
  p_credit_delta integer,
  p_transaction_type text,
  p_description text,
  p_reference_id uuid default null
)
returns jsonb as $$
declare
  v_new_xp integer;
  v_new_credit integer;
  v_entry credit_ledger;
begin
  select xp_balance, credit_score
    into v_new_xp, v_new_credit
    from profiles where id = p_user_id for update;

  if not found then
    raise exception 'User not found: %', p_user_id;
  end if;

  -- Check sufficient XP for spending
  if p_xp_delta < 0 and v_new_xp + p_xp_delta < 0 then
    raise exception 'Insufficient XP. Balance: %, Requested: %', v_new_xp, abs(p_xp_delta);
  end if;

  v_new_xp := greatest(v_new_xp + p_xp_delta, 0);
  v_new_credit := v_new_credit + p_credit_delta;

  update profiles
    set xp_balance = v_new_xp, credit_score = v_new_credit
    where id = p_user_id;

  insert into credit_ledger (user_id, amount, transaction_type, description, reference_id)
    values (p_user_id, p_xp_delta, p_transaction_type, p_description, p_reference_id)
    returning * into v_entry;

  return jsonb_build_object(
    'xp_balance', v_new_xp,
    'credit_score', v_new_credit,
    'entry', jsonb_build_object(
      'id', v_entry.id,
      'amount', v_entry.amount,
      'transaction_type', v_entry.transaction_type,
      'description', v_entry.description,
      'created_at', v_entry.created_at
    )
  );
end;
$$ language plpgsql security definer;

-- ── Joint Liability: Deduct Endorser Credit ───────────

create or replace function joint_liability_penalty(
  p_endorsee_id uuid,
  p_penalty integer default 1
)
returns void as $$
declare
  v_endorsement endorsements;
begin
  select * into v_endorsement
    from endorsements
    where endorsee_id = p_endorsee_id and status = 'active'
    limit 1;

  if found then
    perform update_xp_and_credits(
      v_endorsement.endorser_id,
      0,
      -p_penalty,
      'penalty',
      '连带责任：被担保人信用分扣除',
      p_endorsee_id
    );
  end if;
end;
$$ language plpgsql security definer;

-- ── Withdrawals (提现) ─────────────────────────────────

create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  xp_amount integer not null,
  cash_amount numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'rejected')),
  created_at timestamptz not null default now()
);

alter table withdrawals enable row level security;

create policy "Users can view own withdrawals"
  on withdrawals for select using (auth.uid() = user_id);

create policy "Users can create withdrawals"
  on withdrawals for insert with check (auth.uid() = user_id);

-- ── Forum Posts (论坛帖子) ──────────────────────────────

create table if not exists forum_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  content text not null,
  category text not null default '综合讨论',
  reply_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table forum_posts enable row level security;

create policy "Forum posts viewable by everyone"
  on forum_posts for select using (true);

create policy "Authenticated users can create posts"
  on forum_posts for insert with check (auth.uid() = author_id);

-- ── Forum Replies (论坛回复) ─────────────────────────────

create table if not exists forum_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references forum_posts(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

alter table forum_replies enable row level security;

create policy "Forum replies viewable by everyone"
  on forum_replies for select using (true);

create policy "Authenticated users can create replies"
  on forum_replies for insert with check (auth.uid() = author_id);

-- ── Increment Reply Count RPC ──────────────────────────

create or replace function increment_reply_count(post_id uuid)
returns void as $$
begin
  update forum_posts set reply_count = reply_count + 1 where id = post_id;
end;
$$ language plpgsql security definer;
