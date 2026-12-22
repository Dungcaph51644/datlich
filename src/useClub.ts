import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { message, rpc, selectAll, supabase as defaultClient } from './lib';
import { noteDrafts } from './drafts';
import { createRefreshQueue } from './refreshQueue';
import { loadClubSnapshots } from './clubTransport';
import { attendanceWriteRequest } from './attendanceAccess';
import { useTransientNotice } from './useTransientNotice';
import { loadMemberHub } from './memberHonors';
import {
  createMemberAvatar,
  memberAvatarUrl,
  uploadMemberAvatar,
  type AvatarUploadAttempt,
} from './memberAvatarUpload';
import { registrationMoment, type RegistrationMoment } from './mascot';
import { isPaymentQrPath, uploadPaymentQr as uploadQr } from './paymentQr';
import {
  EMPTY,
  type Account,
  type Attendance,
  type Audit,
  type CourtSession,
  type Member,
  type Roster,
  type Snapshot,
  type QuickSnapshot,
  type SessionTemplate,
  type BulkResult,
} from './types';

const identityKey = 'badminton.selected-member';
const bookingIdentityKey = 'badminton.booking-token';
function rememberedBookingToken() {
  try {
    return localStorage.getItem(bookingIdentityKey);
  } catch {
    return null;
  }
}
function rememberedMember() {
  try {
    return localStorage.getItem(identityKey);
  } catch {
    return null;
  }
}

export function useClub(supabase = defaultClient) {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Snapshot>(EMPTY);
  const [loading, setLoading] = useState(!!supabase);
  const [online, setOnline] = useState(navigator.onLine);
  const [realtime, setRealtime] = useState(false);
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'failed'
  >('idle');
  const { notice, setNotice } = useTransientNotice(saveState);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    rememberedMember,
  );
  const [quickReady, setQuickReady] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [activityError, setActivityError] = useState('');
  const [bookingToken, setBookingToken] = useState<string | null>(
    rememberedBookingToken,
  );
  const bookingTokenRef = useRef(bookingToken);
  const userId = user?.id ?? null;
  const refreshQueue = useRef<ReturnType<typeof createRefreshQueue> | null>(
    null,
  );
  const writing = useRef(new Set<string>());
  const [pendingAttendance, setPendingAttendance] = useState(new Set<string>());
  const bookingReady = data.booking !== null;
  const bookingRealtimeReady = data.booking?.realtime_enabled ?? true;
  const pendingWrites = useRef(0);
  const failedBatch = useRef(false);
  const readFailed = useRef(false);
  const sequence = useRef(0);
  const authIdentity = useRef<string | null>(null);
  const appSnapshotCapability = useRef<boolean | null>(null);
  const [registrationEvent, setRegistrationEvent] =
    useState<RegistrationMoment | null>(null);
  const registrationSequence = useRef(0);

  function changeBookingToken(token: string | null) {
    if (bookingTokenRef.current === token) return;
    bookingTokenRef.current = token;
    sequence.current++;
    setBookingToken(token);
    setData(EMPTY);
    setLoading(true);
    setQuickReady(false);
  }

  // Network state is useful even before a backend has been configured.
  useEffect(() => {
    const connected = () => setOnline(true);
    const disconnected = () => {
      setOnline(false);
      setRealtime(false);
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (noteDrafts.size) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    const identityChanged = (event: StorageEvent) => {
      if (event.key === bookingIdentityKey) {
        changeBookingToken(event.newValue);
      }
    };
    window.addEventListener('storage', identityChanged);
    window.addEventListener('online', connected);
    window.addEventListener('offline', disconnected);
    return () => {
      window.removeEventListener('online', connected);
      window.removeEventListener('offline', disconnected);
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('storage', identityChanged);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const receiveUser = (nextUser: User | null) => {
      if (!active) return;
      if (authIdentity.current !== (nextUser?.id ?? null)) {
        sequence.current++;
        setLoading(true);
        setData(EMPTY);
        setQuickReady(false);
      }
      authIdentity.current = nextUser?.id ?? null;
      setUser(nextUser);
    };
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message);
      receiveUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // Token refresh must not erase the loaded roster. Only changing
        // identity immediately clears private data.
        receiveUser(session?.user ?? null);
      },
    );
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const read = useCallback(async () => {
    if (!supabase || !navigator.onLine) {
      readFailed.current = true;
      setLoading(false);
      return;
    }
    const seq = ++sequence.current;
    try {
      const token = bookingTokenRef.current;
      const client = supabase;
      const snapshots = {
        rpc: (name: string, args?: Record<string, unknown>) =>
          typeof AbortSignal.timeout === 'function'
            ? client.rpc(name, args).abortSignal(AbortSignal.timeout(15_000))
            : client.rpc(name, args),
      };
      // The optional profile request never blocks the schedule or registration.
      const profiles = loadMemberHub(snapshots, token);
      const { snapshot, booking, activities, bookingProblem, activityProblem } =
        await loadClubSnapshots(snapshots, token, appSnapshotCapability);
      if (seq !== sequence.current) return;
      const sessions =
        snapshot?.sessions ??
        (await rpc<CourtSession[]>('get_public_schedule'));
      let account: Account | null = null;
      if (userId) {
        const result = await supabase
          .from('account_links')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        if (result.error) throw result.error;
        account = result.data;
      }
      let members: Member[] = snapshot?.members ?? [],
        attendance: Attendance[] = snapshot?.attendance ?? [],
        audits: Audit[] = [],
        templates: SessionTemplate[] = [],
        roster: Roster[] = snapshot?.roster ?? [];
      if (account && !snapshot) {
        const results = await Promise.all([
          selectAll<Member>('members'),
          selectAll<Attendance>('attendance'),
          selectAll<Roster>('session_roster'),
          account.role === 'admin'
            ? supabase
                .from('audit_log')
                .select(
                  'id,actor_name,action,table_name,record_id,changed_fields,created_at',
                )
                .order('id', { ascending: false })
                .limit(80)
            : Promise.resolve({ data: [], error: null }),
        ]);
        for (const r of results) if (r.error) throw r.error;
        members = results[0].data as Member[];
        attendance = results[1].data as Attendance[];
        roster = results[2].data as Roster[];
        audits = results[3].data as Audit[];
        if (!members.some((m) => m.id === account?.member_id && m.active)) {
          account = null;
          members = [];
          attendance = [];
          audits = [];
          roster = [];
        }
      }
      if (snapshot && account?.role === 'admin') {
        const results = await Promise.all([
          supabase
            .from('audit_log')
            .select(
              'id,actor_name,action,table_name,record_id,changed_fields,created_at',
            )
            .order('id', { ascending: false })
            .limit(80),
          supabase.from('session_templates').select('*').order('name'),
        ]);
        for (const result of results) if (result.error) throw result.error;
        audits = results[0].data as Audit[];
        templates = results[1].data as SessionTemplate[];
      }
      if (
        account &&
        !members.some((m) => m.id === account?.member_id && m.active)
      )
        account = null;
      if (seq === sequence.current) {
        const viewer = booking?.verified_member_id ?? null;
        setData((prior) => ({
          memberHub:
            prior.memberHub?.viewer_member_id === viewer
              ? prior.memberHub
              : null,
          memberHubError: prior.memberHubError,
          announcements: snapshot?.announcements,
          sessions,
          account,
          members,
          attendance,
          audits,
          roster,
          templates,
          booking,
          activities,
        }));
        void profiles.then(({ memberHub, memberHubError }) => {
          if (seq !== sequence.current) return;
          // A token can expire between the two requests. Never expose the previous viewer.
          if (memberHub && memberHub.viewer_member_id !== viewer) {
            setData((prior) => ({
              ...prior,
              memberHub: null,
              memberHubError:
                'Danh tính vừa thay đổi. Hãy tải lại để xem hồ sơ mới nhất.',
            }));
            return;
          }
          setData((prior) => ({
            ...prior,
            memberHub: memberHub ?? prior.memberHub,
            memberHubError,
          }));
        });
        setBookingError(bookingProblem);
        setActivityError(activityProblem);
        setQuickReady(!!snapshot);
        readFailed.current = false;
        setError('');
      }
    } catch (err) {
      if (seq === sequence.current) {
        readFailed.current = true;
        setError(message(err));
      }
    } finally {
      if (seq === sequence.current) setLoading(false);
    }
  }, [supabase, userId]);

  const reload = useCallback(
    () => refreshQueue.current?.reload() ?? Promise.resolve(),
    [],
  );

  useEffect(() => {
    if (!supabase) return;
    const queue = createRefreshQueue(read);
    refreshQueue.current = queue;
    void queue.reload();
    return () => {
      sequence.current++;
      queue.stop();
      refreshQueue.current = null;
    };
  }, [supabase, read, bookingToken]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const refresh = () => {
      if (active && !document.hidden && navigator.onLine)
        refreshQueue.current?.schedule();
    };
    const channel = supabase.channel(`club-${userId ?? 'public'}`);
    const tables = ['sessions'];
    if (quickReady || userId)
      tables.push('members', 'attendance', 'session_roster');
    if (userId) {
      tables.push('account_links', 'audit_log');
      if (quickReady) tables.push('session_templates');
    }
    if (bookingReady) tables.push('booking_sync');
    for (const table of tables)
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        refresh,
      );
    channel.subscribe((status) => {
      if (!active) return;
      setRealtime(status === 'SUBSCRIBED' && bookingRealtimeReady);
      if (status === 'SUBSCRIBED') refresh(); // full reconciliation after reconnect
    });
    const connected = () => {
      setOnline(true);
      setRealtime(
        supabase!.realtime.isConnected() &&
          channel.state === 'joined' &&
          bookingRealtimeReady,
      );
      refresh();
    };
    window.addEventListener('online', connected);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const reconcile = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(reconcile);
      window.removeEventListener('online', connected);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      void supabase!.removeChannel(channel);
    };
  }, [supabase, userId, quickReady, bookingReady, bookingRealtimeReady]);

  const memberId = selectedMemberId ?? data.account?.member_id ?? null;
  const me = data.members.find((m) => m.id === memberId && m.active) ?? null;
  useEffect(() => {
    if (!quickReady || loading || !selectedMemberId) return;
    if (!data.members.some((m) => m.id === selectedMemberId && m.active)) {
      setSelectedMemberId(null);
      try {
        localStorage.removeItem(identityKey);
      } catch {
        /* memory fallback */
      }
    }
  }, [quickReady, loading, selectedMemberId, data.members]);
  function chooseMember(id: string | null) {
    if (id && !data.members.some((m) => m.id === id && m.active)) return;
    setSelectedMemberId(id);
    try {
      if (id) localStorage.setItem(identityKey, id);
      else localStorage.removeItem(identityKey);
    } catch {
      /* Safari private mode: use this tab */
    }
  }

  async function run(
    task: () => Promise<unknown>,
    success = 'Đã lưu thay đổi',
    silent = false,
  ) {
    if (!online || !supabase) {
      setSaveState('failed');
      setNotice(
        !online
          ? 'Đang mất mạng. Thay đổi chưa được lưu.'
          : 'Chưa cấu hình Supabase.',
      );
      return false;
    }
    if (pendingWrites.current++ === 0) failedBatch.current = false;
    setSaveState('saving');
    if (!silent) setNotice('');
    try {
      await task();
      if (!silent && !failedBatch.current) setNotice(success);
      // Identity changes already trigger an initial read under the new token.
      if (
        bookingToken === bookingTokenRef.current &&
        userId === authIdentity.current
      ) {
        await reload();
        if (readFailed.current && !silent && !failedBatch.current)
          setNotice('Đã lưu trên máy chủ. Chưa tải lại được dữ liệu mới nhất.');
      }
      return true;
    } catch (err) {
      failedBatch.current = true;
      setNotice(message(err));
      // Bring the conflicting server value into the still-open form, keeping
      // its local draft intact so the user can explicitly resolve the conflict.
      await reload();
      return false;
    } finally {
      pendingWrites.current--;
      setSaveState(
        pendingWrites.current
          ? 'saving'
          : failedBatch.current
            ? 'failed'
            : 'saved',
      );
    }
  }
  async function withStatusLock<T>(
    keys: string[],
    task: () => Promise<T>,
    busyResult: T,
  ) {
    if (keys.some((key) => writing.current.has(key))) {
      setNotice('Đang lưu đăng ký cho ca này. Vui lòng chờ một chút.');
      return busyResult;
    }
    keys.forEach((key) => writing.current.add(key));
    setPendingAttendance(new Set(writing.current));
    try {
      return await task();
    } finally {
      keys.forEach((key) => writing.current.delete(key));
      setPendingAttendance(new Set(writing.current));
    }
  }
  async function saveAttendance(
    args: Record<string, unknown>,
    success = 'Đã lưu đăng ký',
    silent = false,
  ) {
    const write = attendanceWriteRequest(
      args,
      data,
      quickReady,
      bookingTokenRef.current,
    );
    const submit = () =>
      run(() => rpc(write.name, write.args), success, silent);
    const ok =
      args.p_status == null
        ? await submit()
        : await withStatusLock(
            [`${args.p_session_id}:${args.p_member_id}`],
            submit,
            false,
          );
    if (ok) {
      const event = registrationMoment(
        data,
        me?.id ?? null,
        args.p_member_id,
        typeof args.p_session_id === 'string' ? [args.p_session_id] : [],
        args.p_status,
        ++registrationSequence.current,
      );
      if (event) setRegistrationEvent(event);
    }
    return ok;
  }
  function bookingRpc<T = unknown>(
    name: string,
    args: Record<string, unknown> = {},
  ) {
    return rpc<T>(name, { ...args, p_token: bookingTokenRef.current });
  }
  async function verifyBookingIdentity(code: string) {
    return run(async () => {
      const identity = await rpc<{ token: string }>(
        'activate_booking_identity',
        { p_code: code },
      );
      changeBookingToken(identity.token);
      try {
        localStorage.setItem(bookingIdentityKey, identity.token);
      } catch {
        /* keep the verified session in memory */
      }
    }, 'Đã xác minh danh tính cá nhân');
  }
  async function leaveBookingIdentity() {
    return run(async () => {
      await bookingRpc('end_booking_identity');
      changeBookingToken(null);
      try {
        localStorage.removeItem(bookingIdentityKey);
      } catch {
        /* memory fallback */
      }
    }, 'Đã đăng xuất danh tính cá nhân trên thiết bị này');
  }
  async function saveMany(
    sessionIds: string[],
    status: string,
  ): Promise<BulkResult[] | null> {
    if (!me) return null;
    let result: BulkResult[] | null = null;
    const ok = await run(
      async () => {
        result = await rpc<BulkResult[]>(
          data.account?.role === 'admin'
            ? 'set_many_attendance'
            : 'quick_set_many_attendance',
          {
            p_session_ids: sessionIds,
            p_member_id: me.id,
            p_status: status,
          },
        );
      },
      'Đã xử lý các ca/sân đã chọn',
      true,
    );
    const rows = result as BulkResult[] | null;
    if (ok && rows) {
      const event = registrationMoment(
        data,
        me.id,
        me.id,
        rows
          .filter((row) => row.ok && sessionIds.includes(row.session_id))
          .map((row) => row.session_id),
        status,
        ++registrationSequence.current,
      );
      if (event) setRegistrationEvent(event);
      const failures = rows.filter((row) => !row.ok).length;
      if (failures) {
        failedBatch.current = true;
        setSaveState(pendingWrites.current ? 'saving' : 'failed');
        setNotice(
          `${rows.length - failures} ca đã lưu; ${failures} ca chưa lưu. Xem kết quả từng ca bên dưới.`,
        );
      } else
        setNotice(
          `Đã lưu ${rows.length} ca/sân.${readFailed.current ? ' Chưa tải lại được danh sách.' : ''}`,
        );
    }
    return ok ? rows : null;
  }
  return {
    ...data,
    user,
    online,
    realtime,
    error,
    loading,
    saveState,
    notice,
    setNotice,
    reload,
    run,
    me,
    memberId: me?.id ?? null,
    quickReady,
    chooseMember,
    saveAttendance,
    pendingAttendance,
    saveMany: (ids: string[], status: string) =>
      withStatusLock(
        ids.map((id) => `${id}:${me?.id}`),
        () => saveMany(ids, status),
        null,
      ),
    registrationEvent,
    bookingReady,
    bookingError,
    activityError,
    bookingRpc,
    prepareMemberAvatar: createMemberAvatar,
    memberAvatarUrl,
    uploadMemberAvatar: (attempt: AvatarUploadAttempt) => {
      if (!supabase) return Promise.reject(new Error('Chưa kết nối Supabase.'));
      return uploadMemberAvatar(attempt, {
        prepare: (args) => bookingRpc('prepare_member_avatar_upload', args),
        complete: (path) =>
          bookingRpc('complete_member_avatar_upload', { p_path: path }),
        storage: supabase.storage,
      });
    },
    paymentQrUrl: (path: string) =>
      supabase && isPaymentQrPath(path)
        ? supabase.storage.from('payment-qrs').getPublicUrl(path).data.publicUrl
        : '',
    uploadPaymentQr: (file: File, activityId: string) => {
      if (!supabase) return Promise.reject(new Error('Chưa kết nối Supabase.'));
      return uploadQr(file, activityId, {
        prepare: (args) => bookingRpc('prepare_payment_qr_upload', args),
        complete: (path) =>
          bookingRpc('complete_payment_qr_upload', { p_path: path }),
        storage: supabase.storage,
      });
    },
    uploadMemberPaymentQr: (file: File) => {
      if (!supabase) return Promise.reject(new Error('Chưa kết nối Supabase.'));
      return uploadQr(file, '', {
        prepare: ({ p_mime, p_size }) =>
          bookingRpc('prepare_member_payment_qr_upload', { p_mime, p_size }),
        complete: (path) =>
          bookingRpc('complete_member_payment_qr_upload', { p_path: path }),
        storage: supabase.storage,
      });
    },
    verifyBookingIdentity,
    leaveBookingIdentity,
  };
}
