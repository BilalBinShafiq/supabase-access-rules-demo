-- Made-up demo data for local use only. No real people or companies.
-- Both demo users have the password: demo-password

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt('demo-password', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'owner@harbour-dogs.example'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'owner@northside-bikes.example')
) as demo (id, email);

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users;

insert into public.companies (id, name) values
  ('a0000000-0000-4000-8000-00000000000a', 'Harbour Dog Grooming'),
  ('b0000000-0000-4000-8000-00000000000b', 'Northside Bike Repairs');

insert into public.company_members (user_id, company_id) values
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a'),
  ('b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000b');

insert into public.bookings (company_id, customer_name, service, starts_at) values
  ('a0000000-0000-4000-8000-00000000000a', 'Priya Nair',    'Full groom, cockapoo',   '2027-03-01 09:00+00'),
  ('b0000000-0000-4000-8000-00000000000b', 'Tom Ellery',    'Brake service',          '2027-03-01 09:30+00'),
  ('a0000000-0000-4000-8000-00000000000a', 'Marcus Webb',   'Nail trim, greyhound',   '2027-03-01 10:30+00'),
  ('b0000000-0000-4000-8000-00000000000b', 'Ines Carvalho', 'Full tune-up',           '2027-03-01 11:00+00'),
  ('b0000000-0000-4000-8000-00000000000b', 'Dan Okafor',    'Wheel rebuild',          '2027-03-01 13:15+00'),
  ('a0000000-0000-4000-8000-00000000000a', 'Sofia Lindgren','Bath and brush, collie', '2027-03-01 14:00+00'),
  ('a0000000-0000-4000-8000-00000000000a', 'Jack Doyle',    'Puppy first visit',      '2027-03-01 15:30+00'),
  ('b0000000-0000-4000-8000-00000000000b', 'Grace Whitlock','Gear replacement',       '2027-03-01 16:00+00');
