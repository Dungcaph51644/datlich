import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { avatarPath, type MemberHub } from './memberHonors';
import { memberAvatarUrl } from './memberAvatarUpload';

const MemberStyles = createContext(
  new Map<string, MemberHub['profiles'][number]>(),
);
export function MemberStyleProvider({
  hub,
  children,
}: {
  hub: MemberHub | null;
  children: ReactNode;
}) {
  const styles = useMemo(
    () => new Map(hub?.profiles.map((p) => [p.member_id, p])),
    [hub],
  );
  return (
    <MemberStyles.Provider value={styles}>{children}</MemberStyles.Provider>
  );
}
export function MemberAvatar({
  id,
  name,
  className = '',
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const profile = useContext(MemberStyles).get(id);
  const src =
    memberAvatarUrl(profile?.avatar_path) ||
    avatarPath(profile?.avatar_key ?? '');
  const [failedSrc, setFailedSrc] = useState('');
  return (
    <span className={`avatar honor-avatar ${className}`} aria-hidden="true">
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          width="48"
          height="48"
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        name.trim().split(' ').at(-1)?.[0]
      )}
    </span>
  );
}
