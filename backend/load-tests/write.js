// Write scenario: authenticated updates, each one with an audit record
import http from 'k6/http';
import { check, fail, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 20 },
    { duration: '30s', target: 0 },
  ],
  summaryTrendStats: ['avg', 'med', 'p(95)', 'max'],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:update}': ['p(95)<800'],
  },
};

export function setup() {
  const login = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({
      username: __ENV.ADMIN_USERNAME || 'admin',
      password: __ENV.ADMIN_PASSWORD,
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  if (login.status !== 200) fail(`Login failed: ${login.status}`);

  // Only the generated load-test villages are modified
  const list = http.get(`${BASE_URL}/api/v1/villages?name=Load&size=100`);
  const ids = list.json('data').map((village) => village.id);
  if (ids.length === 0) fail('No load data. Run the seed with SEED_BULK');

  return { token: login.json('accessToken'), ids };
}

export default function (data) {
  const id = data.ids[Math.floor(Math.random() * data.ids.length)];

  const response = http.patch(
    `${BASE_URL}/api/v1/villages/${id}`,
    JSON.stringify({ description: `load test ${Date.now()}` }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.token}`,
      },
      tags: { name: 'update' },
    },
  );
  check(response, { 'status is 200': (r) => r.status === 200 });
  sleep(0.5);
}