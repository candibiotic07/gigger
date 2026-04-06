
-- 1. PROFILES Table (Extends usage of auth.users)
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  email text not null,
  full_name text,
  is_pro boolean default false,
  stripe_customer_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  primary key (id)
);

-- 2. RLS Policies
alter table public.profiles enable row level security;

create policy "Users can view their own profile" 
on public.profiles for select 
using ( auth.uid() = id );

create policy "Users can update their own profile" 
on public.profiles for update 
using ( auth.uid() = id );

-- 3. Trigger to create profile on signup
create function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. USAGE LOGS (Optional: Track usage for free tier limits)
create table public.usage_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id),
  action_type text not null, -- 'generate_proposal'
  details jsonb,
  created_at timestamptz default now()
);

alter table public.usage_logs enable row level security;

create policy "Users can view their own logs"
on public.usage_logs for select
using ( auth.uid() = user_id );

create policy "Service role can insert logs"
on public.usage_logs for insert
with check ( true ); -- Usually handled by backend function
