import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { MutationOriginGuard } from '../src/common/guards/mutation-origin.guard';
import { PublicController } from '../src/public/public.controller';
import { PublicService } from '../src/public/public.service';
import { PublicFormProtectionService } from '../src/common/security/public-form-protection.service';

describe('PublicController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PublicController],
      providers: [
        {
          provide: PublicService,
          useValue: {
            getOverview: jest.fn().mockReturnValue({
              categoryCount: 11,
              productCount: 26,
              leadCount: 3,
              brandCount: 18,
            }),
            getCategories: jest.fn().mockReturnValue([]),
            getBrands: jest.fn().mockReturnValue([]),
            getProducts: jest.fn().mockReturnValue([]),
            getProductBySlug: jest.fn().mockReturnValue(null),
            getBrandBySlug: jest.fn().mockReturnValue(null),
            createLead: jest.fn().mockResolvedValue({
              id: 'lead-1',
              status: 'NEW',
            }),
          },
        },
        {
          provide: PublicFormProtectionService,
          useValue: { verify: jest.fn().mockResolvedValue(undefined) },
        },
        MutationOriginGuard,
        {
          provide: ConfigService,
          useValue: { get: jest.fn() },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the public overview endpoint', async () => {
    const server = app.getHttpServer() as App;

    await request(server)
      .get('/api/public/overview')
      .expect(200)
      .expect(
        ({ body }: { body: { categoryCount: number; brandCount: number } }) => {
          expect(body.categoryCount).toBe(11);
          expect(body.brandCount).toBe(18);
        },
      );
  });
});
