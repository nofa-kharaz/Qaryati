// Read-heavy scenario: village listing, search and details
import http from 'k6/http';
import { check, fail, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  summaryTrendStats: ['avg', 'med', 'p(95)', 'max'],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    // One line per request type, to see which one is the slowest
    'http_req_duration{name:list}': ['p(95)<500'],
    'http_req_duration{name:search}': ['p(95)<500'],
    'http_req_duration{name:details}': ['p(95)<500'],
  },
};

export function setup() {
  const response = http.get(`${BASE_URL}/api/v1/villages?name=Load&size=100`);
  if (response.status !== 200) fail(`API not ready: ${response.status}`);

  const ids = response.json('data').map((village) => village.id);
  if (ids.length === 0) fail('No load data. Run the seed with SEED_BULK');

  return { ids };
}

function get(path, name) {
  const response = http.get(`${BASE_URL}${path}`, { tags: { name } });
  check(response, { 'status is 200': (r) => r.status === 200 });
}

const random = (max) => Math.floor(Math.random() * max);

export default function (data) {
  get(`/api/v1/villages?page=${random(20)}&size=20`, 'list');
  get(`/api/v1/villages?name=${random(100)}&size=20`, 'search');
  get(`/api/v1/villages/${data.ids[random(data.ids.length)]}`, 'details');
  sleep(0.5);
}