import type { Request } from 'express';
import type { SessionIdentity } from './session';

const requestAuth = new WeakMap<Request, SessionIdentity>();

export function setAuthContext(request: Request, identity: SessionIdentity) {
  requestAuth.set(request, identity);
}

export function getAuthContext(request: Request) {
  return requestAuth.get(request);
}
