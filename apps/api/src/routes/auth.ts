import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { ADMIN_SESSION_COOKIE, createSessionToken, credentialsMatch } from '../auth/session';
import type { SessionIdentity } from '../auth/session';
import { verifyPassword } from '../auth/password';
import { getAuthContext } from '../auth/context';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../middleware/async-handler';
import { requireAuthenticated } from '../middleware/require-auth';

const loginSchema = z.object({
  username: z.string().min(1).max(120),
  password: z.string().min(1).max(200),
});
const fallbackPasswordHash = `scrypt$AAAAAAAAAAAAAAAAAAAAAA$${Buffer.alloc(64).toString('base64url')}`;

export const authRouter = Router();

authRouter.get('/session', requireAuthenticated, (request, response) => {
  const auth = getAuthContext(request);
  if (!auth) {
    response.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'يجب تسجيل الدخول للمتابعة.' },
    });
    return;
  }

  response.status(200).json({
    data: {
      authenticated: true,
      role: auth.role,
      centerId: auth.role === 'CENTER_SUPERVISOR' ? auth.centerId : undefined,
    },
  });
});

authRouter.post(
  '/login',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  asyncHandler(async (request, response) => {
    if (!env.SESSION_SECRET) {
      response.status(503).json({
        error: {
          code: 'AUTH_NOT_CONFIGURED',
          message: 'لم يُضبط سر الجلسات في إعدادات الخادم.',
        },
      });
      return;
    }

    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
        },
      });
      return;
    }

    let identity: SessionIdentity;
    if (credentialsMatch(parsed.data.username, parsed.data.password)) {
      identity = { role: 'ADMIN' as const, username: parsed.data.username };
    } else {
      const supervisor = await prisma.centerSupervisor.findUnique({
        where: { username: parsed.data.username },
        select: { id: true, centerId: true, username: true, passwordHash: true },
      });
      const validPassword = await verifyPassword(
        parsed.data.password,
        supervisor?.passwordHash ?? fallbackPasswordHash,
      );
      if (!supervisor || !validPassword) {
        response.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
          },
        });
        return;
      }
      identity = {
        role: 'CENTER_SUPERVISOR' as const,
        username: supervisor.username,
        centerId: supervisor.centerId,
        supervisorId: supervisor.id,
      };
    }

    response.cookie(ADMIN_SESSION_COOKIE, createSessionToken(identity, env.SESSION_SECRET), {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 8 * 60 * 60 * 1000,
      path: '/',
    });
    response.status(200).json({
      data: {
        authenticated: true,
        role: identity.role,
        centerId: identity.role === 'CENTER_SUPERVISOR' ? identity.centerId : undefined,
      },
    });
  }),
);

authRouter.post('/logout', (_request, response) => {
  response.clearCookie(ADMIN_SESSION_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  response.status(200).json({ data: { authenticated: false } });
});
