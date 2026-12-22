-- Shared schedule notices. Requires the booking, finance and practical updates migrations.
begin;

create table if not exists private.club_announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (length(message) between 1 and 280),
  priority text not null check (priority in ('normal','urgent')),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  updated_by uuid not null,
  version integer not null default 1,
  withdrawn_at timestamptz
);
alter table private.club_announcements enable row level security;
revoke all on private.club_announcements from public, anon, authenticated;
create index if not exists club_announcements_active on private.club_announcements (expires_at)
  where withdrawn_at is null;

-- Use the existing Realtime revision signal without broadcasting private rows.
drop trigger if exists announcement_sync on private.club_announcements;
create trigger announcement_sync after insert or update on private.club_announcements
  for each row execute function private.booking_touch();

create or replace function public.save_club_announcement(
  p_id uuid, p_message text, p_priority text, p_expires_at timestamptz, p_expected_version integer
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  body text := btrim(p_message, E' \t\n\r');
  saved_id uuid;
begin
  perform private.require_admin();
  if body is null or length(body) not between 1 and 280 then
    raise exception 'Thông báo cần có từ 1 đến 280 ký tự.';
  end if;
  if p_priority is null or p_priority not in ('normal','urgent') then
    raise exception 'Mức độ thông báo không hợp lệ.';
  end if;
  if p_expires_at is null or not isfinite(p_expires_at) or p_expires_at <= now() then
    raise exception 'Chọn thời điểm hết hạn trong tương lai.';
  end if;

  if p_id is null and p_expected_version = 0 then
    insert into private.club_announcements(message, priority, expires_at, updated_by)
      values (body, p_priority, p_expires_at, auth.uid()) returning id into saved_id;
  else
    update private.club_announcements
    set message = body, priority = p_priority, expires_at = p_expires_at,
        updated_at = now(), updated_by = auth.uid(), version = version + 1
    where id = p_id and version = p_expected_version and withdrawn_at is null and expires_at > now()
    returning id into saved_id;
    if not found then
      raise exception 'Thông báo đã thay đổi hoặc hết hạn. Vui lòng mở lại.' using errcode = 'PT409';
    end if;
  end if;
  return saved_id;
end;
$$;

create or replace function public.withdraw_club_announcement(p_id uuid, p_expected_version integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.require_admin();
  update private.club_announcements
  set withdrawn_at = now(), updated_at = now(), updated_by = auth.uid(), version = version + 1
  where id = p_id and version = p_expected_version and withdrawn_at is null and expires_at > now();
  if not found then
    raise exception 'Thông báo đã thay đổi hoặc hết hạn. Vui lòng mở lại.' using errcode = 'PT409';
  end if;
end;
$$;

revoke all on function public.save_club_announcement(uuid,text,text,timestamptz,integer),
  public.withdraw_club_announcement(uuid,integer) from public, anon, authenticated;
grant execute on function public.save_club_announcement(uuid,text,text,timestamptz,integer),
  public.withdraw_club_announcement(uuid,integer) to authenticated;

-- Preserve the combined read contract. No additional round trip on page load.
create or replace function public.get_app_snapshot(p_token text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare booking jsonb; activities jsonb; club jsonb; notices jsonb;
begin
  booking:=public.get_booking_snapshot(p_token);
  activities:=public.get_activity_snapshot(p_token);
  club:=coalesce(activities->'club',booking->'club');
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'message', message, 'priority', priority, 'expires_at', expires_at,
    'updated_at', updated_at, 'version', version
  ) order by (priority='urgent') desc, updated_at desc, id), '[]'::jsonb)
  into notices from private.club_announcements
  where withdrawn_at is null and expires_at > now();
  return jsonb_build_object(
    'version',1,'practical_updates',true,
    'club',club || jsonb_build_object('announcements', notices),
    'booking',booking-'club','activities',activities-'club'
  );
end;
$$;
revoke all on function public.get_app_snapshot(text) from public,anon,authenticated;
grant execute on function public.get_app_snapshot(text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
