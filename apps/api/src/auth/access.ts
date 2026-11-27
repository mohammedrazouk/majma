import type { SessionIdentity } from './session';

export function canAccessCenter(auth: SessionIdentity, centerId: string) {
  return auth.role === 'ADMIN' || auth.centerId === centerId;
}
