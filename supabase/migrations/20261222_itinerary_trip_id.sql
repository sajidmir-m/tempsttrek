-- Trip IDs for itineraries: TT1111, TT1112, ... stored in crm_itineraries.itinerary_number.
-- Existing itineraries without a number are filled oldest first. Safe to run more than once.

begin;

alter table public.crm_itineraries add column if not exists itinerary_number text;

create unique index if not exists idx_crm_itineraries_number on public.crm_itineraries (itinerary_number)
  where itinerary_number is not null;

create sequence if not exists public.crm_itinerary_trip_seq start with 1111;

-- Block new itineraries while existing ones are being numbered.
lock table public.crm_itineraries in share row exclusive mode;

with base as (
  select greatest(1110, coalesce(max(substring(itinerary_number from '^TT([0-9]{1,15})$')::bigint), 1110)) as last_no
  from public.crm_itineraries
),
numbered as (
  select id, row_number() over (order by created_at nulls first, id) as rn
  from public.crm_itineraries
  where itinerary_number is null or btrim(itinerary_number) = ''
)
update public.crm_itineraries i
set itinerary_number = 'TT' || (base.last_no + numbered.rn)
from base, numbered
where i.id = numbered.id;

-- Continue after the highest number in use, and never move the sequence backwards.
select setval(
  'public.crm_itinerary_trip_seq',
  greatest(
    (select coalesce(max(substring(itinerary_number from '^TT([0-9]{1,15})$')::bigint), 1110) + 1
     from public.crm_itineraries),
    (select case when is_called then last_value + 1 else last_value end
     from public.crm_itinerary_trip_seq)
  ),
  false
);

alter table public.crm_itineraries
  alter column itinerary_number set default ('TT' || nextval('public.crm_itinerary_trip_seq'));

grant usage on sequence public.crm_itinerary_trip_seq to authenticated, service_role;

commit;
