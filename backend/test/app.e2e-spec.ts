import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { ParseIdPipe } from '../src/common/pipes/parse-id.pipe';
import { GEOCODING_PROVIDER } from '../src/geocoding/providers/geocoding-provider';
import { UsersService } from '../src/users/users.service';

// Real application and real MySQL. Only the external provider is faked.
describe('Qaryati API (integration)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let viewerToken: string;
  let governorateId: string;
  let villageId: string;

  const place = {
    placeId: 1,
    displayName: 'Test Place',
    latitude: 32.2765,
    longitude: 35.1912,
  };

  const http = () => request(app.getHttpServer());
  const asAdmin = () => ({ Authorization: `Bearer ${adminToken}` });

  const login = async (username: string, password: string) => {
    const response = await http()
      .post('/api/v1/auth/login')
      .send({ username, password })
      .expect(200);

    return response.body.accessToken as string;
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GEOCODING_PROVIDER)
      .useValue({ name: 'Fake', search: () => Promise.resolve([place]) })
      .compile();

    app = moduleFixture.createNestApplication();

    // Same global setup as main.ts
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(
      new ParseIdPipe(),
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    const inserted: { insertId: number } = await app
      .get(DataSource)
      .query('INSERT INTO governorates (name_ar, name_en) VALUES (?, ?)', [
        'نابلس',
        'Nablus',
      ]);
    governorateId = String(inserted.insertId);

    await app.get(UsersService).create({
      username: 'viewer_test',
      email: 'viewer_test@example.com',
      password: 'Viewer_password_1',
      role: 'viewer',
    });

    adminToken = await login(
      process.env.ADMIN_USERNAME as string,
      process.env.ADMIN_PASSWORD as string,
    );
    viewerToken = await login('viewer_test', 'Viewer_password_1');
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('authentication and authorization', () => {
    const body = () => ({ nameAr: 'قرية', governorateId });

    it('rejects a wrong password', async () => {
      await http()
        .post('/api/v1/auth/login')
        .send({ username: 'viewer_test', password: 'wrong' })
        .expect(401);
    });

    it('rejects a write without a token', async () => {
      await http().post('/api/v1/villages').send(body()).expect(401);
    });

    it('rejects a write by a viewer', async () => {
      await http()
        .post('/api/v1/villages')
        .set({ Authorization: `Bearer ${viewerToken}` })
        .send(body())
        .expect(403);
    });
  });

  describe('villages', () => {
    it('creates a village', async () => {
      const response = await http()
        .post('/api/v1/villages')
        .set(asAdmin())
        .send({ nameAr: 'سبسطية', nameEn: 'Sebastia', governorateId })
        .expect(201);

      villageId = response.body.id;
      expect(villageId).toBeDefined();
    });

    it('finds it with search and pagination', async () => {
      const response = await http()
        .get('/api/v1/villages?name=Sebas&page=0&size=5')
        .expect(200);

      expect(response.body.total).toBe(1);
      expect(response.body.data[0].nameAr).toBe('سبسطية');
    });

    it('returns clear errors for bad input', async () => {
      await http()
        .post('/api/v1/villages')
        .set(asAdmin())
        .send({ nameAr: 'قرية', governorateId, unknown: true })
        .expect(400);
      await http().get('/api/v1/villages/abc').expect(400);
      await http().get('/api/v1/villages/999999').expect(404);
    });

    it('records who created it in the audit log', async () => {
      const me = await http()
        .get('/api/v1/auth/me')
        .set(asAdmin())
        .expect(200);
      const response = await http()
        .get(`/api/v1/audit-logs/entity/villages/${villageId}`)
        .set(asAdmin())
        .expect(200);

      expect(response.body.data[0]).toMatchObject({
        action: 'CREATE',
        actorId: me.body.id,
      });
    });
  });

  describe('population, conflicts and verification', () => {
    let firstRecordId: string;

    const createReference = async (title: string) => {
      const response = await http()
        .post('/api/v1/references')
        .set(asAdmin())
        .send({ title, sourceType: 'book' })
        .expect(201);

      return String(response.body.id);
    };

    const addRecord = (population: number, referenceId: string) =>
      http()
        .post(`/api/v1/villages/${villageId}/population`)
        .set(asAdmin())
        .send({ year: 2017, population, referenceId });

    it('keeps conflicting values and marks them disputed', async () => {
      const first = await createReference('Source A');
      const second = await createReference('Source B');

      const created = await addRecord(1000, first).expect(201);
      firstRecordId = created.body.id;
      expect(created.body.status).toBe('PENDING');

      await addRecord(1000, first).expect(409);

      const conflicting = await addRecord(1500, second).expect(201);
      expect(conflicting.body.status).toBe('DISPUTED');

      const trends = await http()
        .get(`/api/v1/villages/${villageId}/population/trends`)
        .expect(200);
      expect(trends.body).toHaveLength(0);
    });

    it('lets an admin verify one value', async () => {
      const verified = await http()
        .patch(`/api/v1/population/${firstRecordId}/verification`)
        .set(asAdmin())
        .send({ status: 'VERIFIED' })
        .expect(200);
      expect(verified.body.status).toBe('VERIFIED');

      const trends = await http()
        .get(`/api/v1/villages/${villageId}/population/trends`)
        .expect(200);
      expect(trends.body).toHaveLength(1);
    });
  });

  describe('geocoding', () => {
    const apply = () =>
      http()
        .post(`/api/v1/villages/${villageId}/geocoding/apply`)
        .set(asAdmin())
        .send({ placeId: place.placeId });

    it('saves a location once and does not overwrite it silently', async () => {
      const response = await apply().expect(201);
      expect(Number(response.body.latitude)).toBeCloseTo(place.latitude);

      await apply().expect(409);
    });
  });

  describe('soft delete', () => {
    it('hides a deleted village', async () => {
      await http()
        .delete(`/api/v1/villages/${villageId}`)
        .set(asAdmin())
        .expect(204);

      await http().get(`/api/v1/villages/${villageId}`).expect(404);
    });
  });
});