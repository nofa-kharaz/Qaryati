import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 1,
    iterations: 10,
};

const BASE_URL = 'http://localhost:3001/api/v1';

export default function () {

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${__ENV.TOKEN}`,
    };

    const body = JSON.stringify({
        year: 1980 + __ITER,
        population: 5000,
        referenceId: "1",
    });

    const response = http.post(
        `${BASE_URL}/villages/1/population`,
        body,
        { headers }
    );

    if (response.status !== 201) {
        console.log(response.status, response.body);
    }

    check(response, {
        'Population created': (r) => r.status === 201,
    });

    sleep(1);
}