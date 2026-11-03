-- 8차시 변경: 용돈 100,000원, 2차 선택은 이유 필수, 이유는 최대 100자.
-- 한 번만 실행한다. 용돈 총액이 바뀌었으므로 기존 선택(1·2·3차)은 지운다. (9차시 성찰은 그대로)
-- 주의: 이미 8차시를 해 본 학급의 선택 기록이 모두 지워진다.

delete from public.choices;

alter table public.choices drop constraint if exists choices_reason_check;
alter table public.choices add constraint choices_reason_check check (char_length(reason) <= 100);

create or replace function public.save_choice(
  p_class_id uuid, p_round int, p_total int, p_consume int, p_reason text
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_stu   public.students;
  v_first public.choices;
begin
  v_stu := (select s from public.students s where s.class_id = p_class_id and s.user_id = auth.uid());
  if v_stu.id is null then raise exception 'not_member'; end if;
  if p_round is null or p_round not between 1 and 3 then raise exception 'invalid_input'; end if;
  if not exists (
    select 1 from public.classes c
     where c.id = p_class_id and (case when p_round = 3 then 10 else 8 end) = any (c.open_lessons)
  ) then
    raise exception 'lesson_closed';
  end if;
  if p_total is null or p_total not between 1000 and 100000
     or p_consume is null or p_consume not between 0 and p_total or p_consume % 100 <> 0
     or char_length(btrim(coalesce(p_reason, ''))) > 100
     or (p_round = 2 and char_length(btrim(coalesce(p_reason, ''))) = 0) then
    raise exception 'invalid_input';
  end if;

  v_first := (select c from public.choices c where c.student_id = v_stu.id and c.round = 1);
  if p_round = 1 then
    if exists (select 1 from public.choices c where c.student_id = v_stu.id and c.round = 2) then
      raise exception 'locked';
    end if;
  else
    if v_first.id is null then raise exception 'need_first'; end if;
    if p_total <> v_first.total_amount then raise exception 'invalid_input'; end if;
    if p_round = 2 and exists (select 1 from public.choices c where c.student_id = v_stu.id and c.round = 3) then
      raise exception 'locked';
    end if;
    if p_round = 3 and not exists (select 1 from public.choices c where c.student_id = v_stu.id and c.round = 2) then
      raise exception 'need_second';
    end if;
  end if;

  insert into public.choices (class_id, student_id, round, total_amount, consume_amount, reason)
  values (p_class_id, v_stu.id, p_round, p_total, p_consume, btrim(coalesce(p_reason, '')))
  on conflict (student_id, round) do update
    set total_amount = excluded.total_amount, consume_amount = excluded.consume_amount,
        reason = excluded.reason, updated_at = now();
end $$;
