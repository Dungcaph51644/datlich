create or replace function public.settle_activity_payments(
  p_activity uuid,
  p_operation uuid,
  p_token text default null
) returns void
language plpgsql
security definer
set search_path=''
as $$
declare
  a public.club_activities;
  person jsonb;
  person_id uuid;
  person_operation uuid;
begin
  perform private.finance_access(p_activity,p_token);
  select * into a from public.club_activities where id=p_activity;
  if a.kind<>'badminton' or a.fee_status<>'finalized' or a.final_summary is null then
    raise exception 'Chỉ có thể xác nhận tất cả khoản thu của bảng phí cầu lông đã chốt.';
  end if;
  if p_operation is null then raise exception 'Thiếu mã thao tác chống trùng.'; end if;

  for person in
    select value from jsonb_array_elements(a.final_summary->'people')
  loop
    person_id:=(person->>'id')::uuid;
    person_operation:=md5(p_operation::text||':'||person_id::text)::uuid;
    perform public.record_activity_payment(
      p_activity,
      person_id,
      'settle',
      null,
      person_operation,
      'Người thu đã kiểm tra giao dịch và xác nhận thanh toán đủ',
      p_token
    );
  end loop;
end;
$$;

revoke execute on function public.settle_activity_payments(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.settle_activity_payments(uuid,uuid,text) to anon,authenticated;
