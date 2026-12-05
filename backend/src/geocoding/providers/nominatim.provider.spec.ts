import { NominatimProvider } from './nominatim.provider';

describe('NominatimProvider', () => {
  const originalUserAgent = process.env.NOMINATIM_USER_AGENT;
  const originalFetch = global.fetch;
  const mockFetch = jest.fn();
  let provider: NominatimProvider;

  const response = (status: number, body: unknown = []) => ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });

  beforeEach(() => {
    mockFetch.mockReset();
    global.fetch = mockFetch as unknown as typeof fetch;
    process.env.NOMINATIM_USER_AGENT = 'QaryatiTest/1.0 (test@example.com)';
    provider = new NominatimProvider();
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalUserAgent === undefined) {
      delete process.env.NOMINATIM_USER_AGENT;
    } else {
      process.env.NOMINATIM_USER_AGENT = originalUserAgent;
    }
  });

  it('should map the provider response', async () => {
    mockFetch.mockResolvedValue(
      response(200, [
        { place_id: 1, display_name: 'Sebastia', lat: '32.27', lon: '35.19' },
      ]),
    );

    await expect(provider.search('Sebastia')).resolves.toEqual([
      {
        placeId: 1,
        displayName: 'Sebastia',
        latitude: 32.27,
        longitude: 35.19,
      },
    ]);
  });

  it('should retry once after a temporary failure', async () => {
    mockFetch
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(response(200));

    await expect(provider.search('Sebastia')).resolves.toEqual([]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('should give up after two failures', async () => {
    mockFetch.mockResolvedValue(response(503));

    await expect(provider.search('Sebastia')).rejects.toMatchObject({
      kind: 'unavailable',
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('should not retry when rate limited', async () => {
    mockFetch.mockResolvedValue(response(429));

    await expect(provider.search('Sebastia')).rejects.toMatchObject({
      kind: 'rate-limited',
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('should fail without configuration', async () => {
    delete process.env.NOMINATIM_USER_AGENT;

    await expect(provider.search('Sebastia')).rejects.toMatchObject({
      kind: 'not-configured',
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });
});