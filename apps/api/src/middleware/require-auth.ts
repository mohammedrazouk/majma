import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { ADMIN_SESSION_COOKIE, getCookieValue, verifySessionToken } from '../auth/session';
import { canAccessCenter } from '../auth/access';
import { getAuthContext, setAuthContext } from '../auth/context';
import { prisma } from '../db/prisma';
import { asyncHandler, getRouteParam } from './async-handler';

export const requireAuthenticated: RequestHandler = asyncHandler(
  async (request, response, next) => {
    const token = getCookieValue(request.headers.cookie, ADMIN_SESSION_COOKIE);
    const session = verifySessionToken(token, env.SESSION_SECRET);
    if (!session) {
      response.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول للمتابعة.' },
      });
      return;
    }

    if (session.role === 'ADMIN') {
      if (!env.ADMIN_USERNAME || session.username !== env.ADMIN_USERNAME) {
        response.status(401).json({
          error: { code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول للمتابعة.' },
        });
        return;
      }
      setAuthContext(request, { role: 'ADMIN', username: session.username });
      next();
      return;
    }

    const supervisor = await prisma.centerSupervisor.findUnique({
      where: { id: session.supervisorId },
      select: { id: true, username: true, centerId: true },
    });
    if (
      !supervisor ||
      supervisor.username !== session.username ||
      supervisor.centerId !== session.centerId
    ) {
      response.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول للمتابعة.' },
      });
      return;
    }

    setAuthContext(request, {
      role: 'CENTER_SUPERVISOR',
      username: supervisor.username,
      centerId: supervisor.centerId,
      supervisorId: supervisor.id,
    });
    next();
  },
);

export const requireGlobalAdmin: RequestHandler = (request, response, next) => {
  if (getAuthContext(request)?.role !== 'ADMIN') {
    response.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'هذه العملية متاحة للمشرف العام فقط.',
      },
    });
    return;
  }
  next();
};

export const requireCenterAccess: RequestHandler = (request, response, next) => {
  const centerId = getRouteParam(request.params.centerId);
  const auth = getAuthContext(request);
  if (!centerId || !auth || !canAccessCenter(auth, centerId)) {
    response.status(403).json({
      error: {
        code: 'CENTER_ACCESS_DENIED',
        message: 'لا تملك صلاحية الوصول إلى بيانات هذا المركز.',
      },
    });
    return;
  }
  next();
};
