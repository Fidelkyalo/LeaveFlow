import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { rateLimitMiddleware, securityHeadersMiddleware } from './security';
import { LeaveFlowStoreService } from './store.service';
import * as bcrypt from 'bcryptjs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(securityHeadersMiddleware);
  app.use(rateLimitMiddleware);
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-org-id', 'x-employee-id'],
  });

  // Seed demo passwords so the demo org works out of the box in dev mode.
  // Each employee's default password is their first name (lowercase) + "123".
  // e.g. Amara -> amara123, Grace -> grace123, Samuel -> samuel123
  if (process.env.NODE_ENV !== 'production') {
    const store = app.get(LeaveFlowStoreService);
    const demoPairs: Array<{ id: string; plain: string }> = [
      { id: 'emp-amara',       plain: 'amara123'   },
      { id: 'emp-david',       plain: 'david123'   },
      { id: 'emp-grace',       plain: 'grace123'   },
      { id: 'emp-nairobi-dir', plain: 'samuel123'  },
      { id: 'emp-brian',       plain: 'brian123'   },
      { id: 'emp-fatuma',      plain: 'fatuma123'  },
      { id: 'emp-faith',       plain: 'faith123'   },
      { id: 'emp-kevin',       plain: 'kevin123'   },
    ];
    await Promise.all(
      demoPairs.map(async ({ id, plain }) => {
        const hash = await bcrypt.hash(plain, 10);
        store.setPasswordHash(id, hash);
      }),
    );
    console.log('Demo passwords seeded (firstName + "123" for each employee).');
  }

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`LeaveFlow API running on http://localhost:${port}/api/v1`);
}

bootstrap();
