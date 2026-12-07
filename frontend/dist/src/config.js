// Change mode to 'api' once the backend implements API_CONTRACT.md.
// API errors remain visible; the frontend never silently falls back to mock.
export const CONFIG = Object.freeze({ mode: 'mock', baseUrl: '/api', timeoutMs: 12000 });
