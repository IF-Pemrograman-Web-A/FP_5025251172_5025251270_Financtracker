const API_BASE_URL = (
    import.meta.env?.VITE_API_BASE_URL || '/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

export async function apiRequest(
    endpoint,
    {
        method = 'GET',
        body,
        params = {},
        responseType = 'json'
    } = {}
) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            query.append(key, value);
        }
    });

    const url = `${API_BASE_URL}${endpoint}${
        query.size ? `?${query.toString()}` : ''
    }`;

    const options = {
        method,
        credentials: 'include',
        headers: {
            Accept: responseType === 'blob'
                ? 'image/*'
                : 'application/json'
        }
    };

    if (body instanceof FormData) {
        options.body = body;
    } else if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(url, options);
    } catch {
        throw new ApiError(
            'Unable to connect to the server.',
            0
        );
    }

    if (!response.ok) {
        let message = response.status === 401
            ? 'Please sign in first.'
            : 'Request failed. Please try again.';

        try {
            const data = await response.json();
            message = data.message || data.error?.message || message;
        } catch {
            // Keep the default error message.
        }

        throw new ApiError(message, response.status);
    }

    if (response.status === 204) {
        return null;
    }

    if (responseType === 'blob') {
        return response.blob();
    }

    try {
        return await response.json();
    } catch {
        throw new ApiError(
            'Invalid server response.',
            response.status
        );
    }
}
