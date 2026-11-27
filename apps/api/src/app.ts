import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { logger } from './config/logger';
import { errorHandler } from './middleware/error';
import { authRouter } from './routes/auth';
import { centersRouter } from './routes/centers';
import { employeeApplicationsRouter } from './routes/employee-applications';
import { employeeAssignmentsRouter } from './routes/employee-assignments';
import { publicRegistrationRouter } from './routes/public-registration';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(pinoHttp({ logger }));
app.use(express.json({ limit: '4mb' }));

app.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/centers', centersRouter);
app.use('/api/v1/centers', employeeAssignmentsRouter);
app.use('/api/v1/employee-applications', employeeApplicationsRouter);
app.use('/api/v1/public', publicRegistrationRouter);
app.use(errorHandler);
