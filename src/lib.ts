import { sessionAttendance } from './attendanceIndex';
import { createClient } from '@supabase/supabase-js';
import type {
  Attendance,
  AttendanceStatus,
  CourtSession,
  Roster,
} from './types';

const url = import.meta.env?.VITE_SUPABASE_URL;
const key = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const loginRedirectUrl = 'https://caulongteam.netlify.app/';
export const configured = !!(
  url?.startsWith('https://') &&
  key &&
  !url.includes('YOUR_PROJECT') &&
  !key.includes('YOUR_')
);
export const supabase = configured
  ? createClient(url, key, {
      auth: { detectSessionInUrl: true, flowType: 'pkce' },
    })
  : null;
export async function rpc<T = unknown>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  if (!supabase)
    throw new Error('Chưa kết nối Supabase. Hãy cấu hình backend theo README.');
  if (!navigator.onLine)
    throw new Error('Bạn đang mất mạng. Dữ liệu chưa được lưu.');
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    if (error.code === 'PGRST202' && name === 'set_verified_attendance')
      throw new Error(
        'Máy chủ chưa bật đăng ký và ghi chú hộ cho thành viên đã xác minh. Người phụ trách cần chạy bản cập nhật quyền đăng ký hộ.',
      );
    if (
      error.code === 'PGRST202' &&
      (name === 'quick_create_member' || name === 'quick_create_session')
    )
      throw new Error(
        'Máy chủ chưa bật tính năng thêm buổi đánh và thành viên bằng tên. Cần cập nhật hệ thống trước khi lưu.',
      );
    throw new Error(error.message);
  }
  return data as T;
}
export function message(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  )
    return error.message;
  return 'Không thể kết nối máy chủ. Vui lòng thử lại.';
}
export async function selectAll<T>(
  table: 'members' | 'attendance' | 'session_roster',
) {
  if (!supabase) throw new Error('Chưa kết nối Supabase.');
  const rows: T[] = [];
  for (let offset = 0; ; offset += 500) {
    let query = supabase
      .from(table)
      .select('*')
      .order(
        table === 'members'
          ? 'code'
          : table === 'attendance'
            ? 'id'
            : 'session_id',
      );
    if (table === 'session_roster') query = query.order('member_id');
    const { data, error } = await query.range(offset, offset + 499);
    if (error) throw error;
    rows.push(...(data as T[]));
    if (data.length < 500) return { data: rows, error: null };
  }
}
export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function monday(offset = 0) {
  const date = vietnamToday();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + offset * 7);
  return date;
}
const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function vietnamDateKey(date: Date) {
  const parts = vietnamDate.formatToParts(date);
  const get = (part: string) => parts.find((p) => p.type === part)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function vietnamToday() {
  return new Date(`${vietnamDateKey(new Date())}T12:00:00`);
}
export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
const formats = new Map<string, Intl.DateTimeFormat>();
export function formatDate(
  value: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  },
) {
  const key = JSON.stringify(opts);
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat('vi-VN', opts);
    formats.set(key, format);
  }
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? 'Ngày không hợp lệ'
    : format.format(date);
}
export function summary(
  session: CourtSession,
  roster: Roster[],
  attendance: Attendance[],
) {
  return sessionAttendance({ roster, attendance }, session.id).counts;
}
export function registrationArgs(
  sessionId: string,
  memberId: string,
  field: 'status' | 'note',
  value: string,
  row?: Attendance,
) {
  return {
    p_session_id: sessionId,
    p_member_id: memberId,
    p_status: field === 'status' ? (value as AttendanceStatus) : null,
    p_note: field === 'note' ? value : null,
    p_expected_note_version: field === 'note' ? (row?.note_version ?? 0) : null,
  };
}
export function courtTime(session: CourtSession, time: string) {
  return Date.parse(session.session_date + 'T' + time + '+07:00');
}

export function localDeadline(value?: string | null) {
  if (!value) return '';
  const d = new Date(new Date(value).getTime() + 7 * 3600000);
  return d.toISOString().slice(0, 16);
}

export function registrationClosed(session: CourtSession, admin = false) {
  if (session.booking_status === 'cancelled') return 'Buổi đánh đã hủy';
  if (courtTime(session, session.end_time) <= Date.now())
    return 'Buổi đánh đã kết thúc';
  if (!admin && session.deadline && new Date(session.deadline) <= new Date())
    return 'Đã hết hạn đăng ký';
  return '';
}
