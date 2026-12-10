-- Permanently remove an event only when it has no financial transactions.
begin;

create table if not exists private.deleted_trip_activities (
  activity_id uuid primary key,
  deleted_by uuid not null references public.members(id) on delete restrict,
  deleted_at timestamptz not null default now()
);
revoke all on private.deleted_trip_activities from public,anon,authenticated;

create or replace function private.finance_audit() returns trigger
language plpgsql security definer set search_path='' as $$
declare mid uuid:=nullif(current_setting('app.booking_member_id',true),'')::uuid; aid uuid; rid uuid; row_data jsonb;
begin
  if TG_TABLE_NAME='club_activities' and TG_OP='DELETE'
     and current_setting('app.delete_trip_activity',true)='on' then
    return null;
  end if;
  row_data:=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  aid:=(row_data->>case when TG_TABLE_NAME='club_activities' then 'id' else 'activity_id' end)::uuid;
  rid:=(row_data->>'id')::uuid;
  insert into public.finance_history(activity_id,actor_member_id,actor_name,action,table_name,record_id,before_data,after_data,reason)
  select aid,mid,m.display_name,TG_OP,TG_TABLE_NAME,rid,case when TG_OP<>'INSERT' then to_jsonb(old) end,case when TG_OP<>'DELETE' then to_jsonb(new) end,coalesce(current_setting('app.finance_reason',true),'') from public.members m where m.id=mid;
  if mid is null then raise exception 'Thao tác tài chính cần danh tính đã xác minh.' using errcode='42501'; end if;
  return null;
end; $$;

create or replace function public.delete_trip_activity(
  p_activity uuid,
  p_expected_version integer,
  p_token text default null
) returns void
language plpgsql security definer set search_path='' as $$
declare mid uuid; a public.club_activities; referenced boolean;
begin
  mid:=private.finance_access(p_activity,p_token);
  perform private.finance_version(p_activity,p_expected_version);
  select * into a from public.club_activities where id=p_activity;
  if a.kind<>'trip' then raise exception 'Chỉ có thể xóa sự kiện du lịch / gặp mặt.'; end if;
  if exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='club_activities' and column_name='merged_into_id') then
    execute 'select exists(select 1 from public.club_activities where merged_into_id=$1)'
      into referenced using p_activity;
    if referenced then
      raise exception 'Sự kiện đang được hoạt động khác tham chiếu nên không thể xóa.';
    end if;
  end if;
  if a.fee_status='finalized' or a.final_summary is not null
     or exists(select 1 from public.activity_expenses where activity_id=p_activity)
     or exists(select 1 from public.activity_ledger where activity_id=p_activity)
     or exists(select 1 from public.activity_finalizations where activity_id=p_activity) then
    raise exception 'Không thể xóa sự kiện đã có khoản thu, khoản chi hoặc lịch sử chốt tài chính.';
  end if;

  insert into private.deleted_trip_activities(activity_id,deleted_by)
  values(p_activity,mid);

  if to_regclass('private.final_payment_organizers') is not null then
    execute 'delete from private.final_payment_organizers where activity_id=$1' using p_activity;
  end if;

  if to_regclass('public.activity_payment_settings') is not null then
    execute 'delete from public.activity_payment_settings where activity_id=$1' using p_activity;
  end if;
  if to_regclass('private.payment_qr_uploads') is not null then
    if to_regclass('storage.objects') is not null then
      if to_regclass('public.activity_payment_settings') is not null then
        execute 'delete from storage.objects o using private.payment_qr_uploads u where u.activity_id=$1 and o.bucket_id=''payment-qrs'' and o.name=u.path and not exists(select 1 from public.activity_payment_settings p where p.qr_path=u.path)' using p_activity;
      else
        execute 'delete from storage.objects o using private.payment_qr_uploads u where u.activity_id=$1 and o.bucket_id=''payment-qrs'' and o.name=u.path' using p_activity;
      end if;
    end if;
    if to_regclass('public.activity_payment_settings') is not null then
      execute 'update private.payment_qr_uploads u set activity_id=(select p.activity_id from public.activity_payment_settings p where p.qr_path=u.path order by p.activity_id limit 1) where u.activity_id=$1 and exists(select 1 from public.activity_payment_settings p where p.qr_path=u.path)' using p_activity;
    end if;
    execute 'delete from private.payment_qr_uploads where activity_id=$1' using p_activity;
  end if;

  if to_regclass('private.trip_cover_uploads') is not null then
    if to_regclass('storage.objects') is not null then
      execute 'delete from storage.objects o using private.trip_cover_uploads u where u.activity_id=$1 and o.bucket_id=''trip-covers'' and o.name=u.path' using p_activity;
    end if;
    execute 'delete from private.trip_cover_uploads where activity_id=$1' using p_activity;
  end if;

  delete from public.trip_checklist where activity_id=p_activity;
  delete from public.trip_participants where activity_id=p_activity;
  delete from public.activity_billable b using public.activity_groups g
    where b.group_id=g.id and g.activity_id=p_activity;
  delete from public.activity_groups where activity_id=p_activity;
  delete from public.finance_history where activity_id=p_activity;

  perform set_config('app.delete_trip_activity','on',true);
  delete from public.club_activities where id=p_activity;
end; $$;

revoke all on function public.delete_trip_activity(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.delete_trip_activity(uuid,integer,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
