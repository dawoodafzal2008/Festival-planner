create table users (id uuid primary key references auth.users on delete cascade, name text, email text, created_at timestamptz default now());
create table festivals (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade,
  festival_name text not null, description text, festival_date date not null, start_time time, end_time time,
  location text, category text, priority text check (priority in ('Low','Medium','High')), created_at timestamptz default now(),
  unique (id, user_id), check (end_time > start_time));
create table reminders (id uuid primary key default gen_random_uuid(), user_id uuid not null, festival_id uuid not null,
  reminder_datetime timestamptz not null, reminder_type text, notification_status text default 'pending', is_completed boolean default false,
  foreign key (festival_id, user_id) references festivals (id, user_id) on delete cascade, unique (festival_id, reminder_datetime));
create table schedules (id uuid primary key default gen_random_uuid(), festival_id uuid not null references festivals on delete cascade,
  activity_name text not null, start_time time, end_time time, location text, description text);
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references users on delete cascade,
  title text, message text, notification_type text, is_read boolean default false, created_at timestamptz default now());
alter table users enable row level security;
alter table festivals enable row level security;
alter table reminders enable row level security;
alter table schedules enable row level security;
alter table notifications enable row level security;
create policy own on users using (id = auth.uid()) with check (id = auth.uid());
create policy own on festivals using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on reminders using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on notifications using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on schedules using (exists (select 1 from festivals f where f.id = festival_id and f.user_id = auth.uid()))
  with check (exists (select 1 from festivals f where f.id = festival_id and f.user_id = auth.uid()));
