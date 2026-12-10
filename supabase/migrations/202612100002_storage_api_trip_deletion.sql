-- Remove event assets through Supabase Storage's API, using short-lived,
-- exact-path capabilities prepared by a verified event manager.
begin;

create table if not exists private.trip_activity_deletion_operations (
  operation_id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.club_activities(id) on delete cascade,
  actor_member_id uuid not null references public.members(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '15 minutes'
);
create index if not exists trip_activity_deletion_activity
  on private.trip_activity_deletion_operations(activity_id,expires_at);

create table if not exists private.trip_activity_deletion_assets (
  operation_id uuid not null references private.trip_activity_deletion_operations(operation_id) on delete cascade,
  bucket_id text not null check(bucket_id in ('trip-covers','payment-qrs')),
  object_path text not null,
  primary key(operation_id,bucket_id,object_path)
);
revoke all on private.trip_activity_deletion_operations,private.trip_activity_deletion_assets
  from public,anon,authenticated;

create or replace function public.can_delete_trip_activity_asset(p_bucket text,p_path text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1
    from private.trip_activity_deletion_assets d
    join private.trip_activity_deletion_operations o using(operation_id)
    where d.bucket_id=p_bucket and d.object_path=p_path and o.expires_at>now()
  );
$$;
revoke all on function public.can_delete_trip_activity_asset(text,text)
  from public,anon,authenticated;
grant execute on function public.can_delete_trip_activity_asset(text,text)
  to anon,authenticated;

do $$
begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists trip_activity_asset_delete on storage.objects';
    execute 'create policy trip_activity_asset_delete on storage.objects for delete to anon,authenticated using (public.can_delete_trip_activity_asset(bucket_id,name))';
  end if;
end;
$$;

create or replace function private.finance_access(
  p_id uuid,p_token text,p_draft boolean default false
) returns uuid language plpgsql security definer set search_path='' as $$
declare mid uuid; a public.club_activities; merged boolean; operation text;
begin
  perform private.booking_lock();
  mid:=private.require_booking_actor(p_token);
  select * into a from public.club_activities where id=p_id for update;
  if not found then raise exception 'Không tìm thấy hoạt động.'; end if;
  if exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='club_activities' and column_name='merged_into_id') then
    execute 'select merged_into_id is not null from public.club_activities where id=$1'
      into merged using p_id;
    if merged then raise exception 'Bảng phí này đã được ghép. Hãy mở bảng phí mới để tiếp tục.' using errcode='40001'; end if;
  end if;
  if not public.is_admin() and not coalesce(a.organizer_id=mid or (a.kind='badminton' and a.organizer_id is null and exists(select 1 from public.activity_groups g join public.sessions s on s.id=g.session_id where g.activity_id=a.id) and not exists(select 1 from public.activity_groups g join public.sessions s on s.id=g.session_id where g.activity_id=a.id and s.organizer_id is distinct from mid)),false) then raise exception 'Chỉ người phụ trách đã xác minh hoặc quản trị viên được quản lý tài chính.' using errcode='42501'; end if;
  if p_draft and a.fee_status='finalized' then raise exception 'Bảng phí đã chốt. Mở lại với lý do trước khi sửa chi phí hoặc người chịu phí.'; end if;
  select d.operation_id::text into operation
    from private.trip_activity_deletion_operations d
    where d.activity_id=p_id and d.expires_at>now()
    order by d.created_at desc limit 1;
  if operation is not null and operation is distinct from nullif(current_setting('app.trip_activity_deletion_operation',true),'') then
    raise exception 'Đang xóa tệp của sự kiện. Hãy thử lại sau khi thao tác hoàn tất hoặc hết hạn.';
  end if;
  return mid;
end;
$$;

create or replace function public.prepare_trip_activity_deletion(
  p_activity uuid,p_expected_version integer,p_token text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare mid uuid; a public.club_activities; v_operation_id uuid; operation_actor uuid; referenced boolean;
begin
  delete from private.trip_activity_deletion_operations
    where activity_id=p_activity and expires_at<=now();
  select d.operation_id,d.actor_member_id into v_operation_id,operation_actor
    from private.trip_activity_deletion_operations d
    where d.activity_id=p_activity and d.expires_at>now()
    order by d.created_at desc limit 1 for update;
  perform set_config('app.trip_activity_deletion_operation',coalesce(v_operation_id::text,''),true);
  mid:=private.finance_access(p_activity,p_token);
  if operation_actor is not null and operation_actor<>mid and not public.is_admin() then
    raise exception 'Chỉ người đã bắt đầu thao tác hoặc quản trị viên mới được tiếp tục xóa.';
  end if;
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

  if v_operation_id is null then
    insert into private.trip_activity_deletion_operations(activity_id,actor_member_id)
    values(p_activity,mid) returning trip_activity_deletion_operations.operation_id into v_operation_id;
  end if;
  delete from private.trip_activity_deletion_assets where trip_activity_deletion_assets.operation_id=v_operation_id;

  if to_regclass('storage.objects') is not null and to_regclass('private.trip_cover_uploads') is not null then
    execute 'insert into private.trip_activity_deletion_assets(operation_id,bucket_id,object_path) select $1,''trip-covers'',u.path from private.trip_cover_uploads u join storage.objects o on o.bucket_id=''trip-covers'' and o.name=u.path where u.activity_id=$2'
      using v_operation_id,p_activity;
  end if;
  if to_regclass('storage.objects') is not null and to_regclass('private.payment_qr_uploads') is not null then
    if to_regclass('public.activity_payment_settings') is not null then
      execute 'insert into private.trip_activity_deletion_assets(operation_id,bucket_id,object_path) select $1,''payment-qrs'',u.path from private.payment_qr_uploads u join storage.objects o on o.bucket_id=''payment-qrs'' and o.name=u.path where u.activity_id=$2 and not exists(select 1 from public.activity_payment_settings p where p.qr_path=u.path and p.activity_id<>$2)'
        using v_operation_id,p_activity;
    else
      execute 'insert into private.trip_activity_deletion_assets(operation_id,bucket_id,object_path) select $1,''payment-qrs'',u.path from private.payment_qr_uploads u join storage.objects o on o.bucket_id=''payment-qrs'' and o.name=u.path where u.activity_id=$2'
        using v_operation_id,p_activity;
    end if;
  end if;

  return jsonb_build_object(
    'operation_id',v_operation_id,
    'assets',coalesce((
      select jsonb_agg(jsonb_build_object('bucket',d.bucket_id,'path',d.object_path) order by d.bucket_id,d.object_path)
      from private.trip_activity_deletion_assets d where d.operation_id=v_operation_id
    ),'[]'::jsonb)
  );
end;
$$;

create or replace function public.complete_trip_activity_deletion(
  p_activity uuid,p_expected_version integer,p_operation_id uuid,p_token text default null
) returns void language plpgsql security definer set search_path='' as $$
declare mid uuid; a public.club_activities; operation_actor uuid; remaining boolean;
begin
  select d.actor_member_id into operation_actor
    from private.trip_activity_deletion_operations d
    where d.operation_id=p_operation_id and d.activity_id=p_activity and d.expires_at>now()
    for update;
  if not found then raise exception 'Quyền xóa tệp đã hết hạn. Hãy bắt đầu lại thao tác xóa.'; end if;
  perform set_config('app.trip_activity_deletion_operation',p_operation_id::text,true);
  mid:=private.finance_access(p_activity,p_token);
  if operation_actor<>mid and not public.is_admin() then
    raise exception 'Chỉ người đã bắt đầu thao tác hoặc quản trị viên mới được tiếp tục xóa.';
  end if;
  perform private.finance_version(p_activity,p_expected_version);
  select * into a from public.club_activities where id=p_activity;
  if a.kind<>'trip' then raise exception 'Chỉ có thể xóa sự kiện du lịch / gặp mặt.'; end if;
  if a.fee_status='finalized' or a.final_summary is not null
     or exists(select 1 from public.activity_expenses where activity_id=p_activity)
     or exists(select 1 from public.activity_ledger where activity_id=p_activity)
     or exists(select 1 from public.activity_finalizations where activity_id=p_activity) then
    raise exception 'Không thể xóa sự kiện đã có khoản thu, khoản chi hoặc lịch sử chốt tài chính.';
  end if;

  if to_regclass('storage.objects') is not null then
    execute 'select exists(select 1 from private.trip_activity_deletion_assets d join storage.objects o on o.bucket_id=d.bucket_id and o.name=d.object_path where d.operation_id=$1)'
      into remaining using p_operation_id;
    if remaining then raise exception 'Máy chủ chưa xác nhận đã xóa hết tệp sự kiện. Hãy thử lại.'; end if;
  end if;

  if to_regclass('public.activity_payment_settings') is not null then
    execute 'delete from public.activity_payment_settings where activity_id=$1' using p_activity;
  end if;
  if to_regclass('private.payment_qr_uploads') is not null then
    if to_regclass('public.activity_payment_settings') is not null then
      execute 'update private.payment_qr_uploads u set activity_id=(select p.activity_id from public.activity_payment_settings p where p.qr_path=u.path order by p.activity_id limit 1) where u.activity_id=$1 and exists(select 1 from public.activity_payment_settings p where p.qr_path=u.path)' using p_activity;
    end if;
    execute 'delete from private.payment_qr_uploads where activity_id=$1' using p_activity;
  end if;
  if to_regclass('private.final_payment_organizers') is not null then
    execute 'delete from private.final_payment_organizers where activity_id=$1' using p_activity;
  end if;
  if to_regclass('private.trip_cover_uploads') is not null then
    execute 'delete from private.trip_cover_uploads where activity_id=$1' using p_activity;
  end if;

  insert into private.deleted_trip_activities(activity_id,deleted_by)
  values(p_activity,mid);
  delete from public.trip_checklist where activity_id=p_activity;
  delete from public.trip_participants where activity_id=p_activity;
  delete from public.activity_billable b using public.activity_groups g
    where b.group_id=g.id and g.activity_id=p_activity;
  delete from public.activity_groups where activity_id=p_activity;
  delete from public.finance_history where activity_id=p_activity;
  delete from private.trip_activity_deletion_operations where operation_id=p_operation_id;

  perform set_config('app.delete_trip_activity','on',true);
  delete from public.club_activities where id=p_activity;
end;
$$;

drop function if exists public.delete_trip_activity(uuid,integer,text);
revoke all on function public.prepare_trip_activity_deletion(uuid,integer,text),
  public.complete_trip_activity_deletion(uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.prepare_trip_activity_deletion(uuid,integer,text),
  public.complete_trip_activity_deletion(uuid,integer,uuid,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
