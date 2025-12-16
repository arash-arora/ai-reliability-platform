
const API_BASE_url = import.meta.env.VITE_API_URL || 'http://localhost:8010';
import { mockRouter } from './mocks/router';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
    const isDemoMode = localStorage.getItem('demoMode') === 'true';
    const isFrontendDemo = import.meta.env.VITE_DEMO_MODE === 'true';

    if (isFrontendDemo) {
        return mockRouter(endpoint, options);
    }

    const defaultHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
    };

    if (options.body instanceof FormData) {
        delete defaultHeaders['Content-Type'];
    }

    const headers = {
        ...defaultHeaders,
        ...(options.headers || {}),
        ...(isDemoMode ? { 'X-Demo-Mode': 'true' } : {})
    };

    // Ensure endpoint starts with / to avoid double slash issues or easy concatenation
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

    // if endpoint is full url, use it, else append to base
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_url}${cleanEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
    }

    return response.json();
}
