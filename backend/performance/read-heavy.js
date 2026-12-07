
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 3,
    duration: '30s',
};

const BASE_URL = 'http://localhost:3001/api/v1';

export default function () {

    const villages = http.get(`${BASE_URL}/villages`);

    check(villages, {
        'Villages status is 200': (r) => r.status === 200,
    });

    const population = http.get(
        `${BASE_URL}/villages/1/population`
    );

    check(population, {
        'Population status is 200': (r) => r.status === 200,
    });

    sleep(3);
}
