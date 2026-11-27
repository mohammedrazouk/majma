import { config } from 'dotenv';
import { resolve } from 'node:path';
import { z } from 'zod';

config({ path: resolve(process.cwd(), '../../.env') });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z.string().url().default('http://localhost:3000'),
    ADMIN_USERNAME: z.string().min(1).optional(),
    ADMIN_PASSWORD: z.string().min(1).optional(),
    SESSION_SECRET: z.string().min(32).optional(),
  })
  .superRefine((config, context) => {
    if (
      config.NODE_ENV === 'production' &&
      config.ADMIN_PASSWORD !== undefined &&
      config.ADMIN_PASSWORD.length < 12
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ADMIN_PASSWORD'],
        message: 'ADMIN_PASSWORD must contain at least 12 characters in production.',
      });
    }
  });

export const env = envSchema.parse(process.env);
