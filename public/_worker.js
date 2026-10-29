export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Forward /api/* requests to Spring Boot backend on Render
    if (url.pathname.startsWith('/api/')) {
      const targetUrl = new URL(request.url);
      targetUrl.hostname = 'skincarestoreapi.onrender.com';
      targetUrl.protocol = 'https:';
      targetUrl.port = '';

      const headers = new Headers(request.headers);
      headers.set('Host', 'skincarestoreapi.onrender.com');

      const backendRequest = new Request(targetUrl.toString(), {
        method: request.method,
        headers: headers,
        body: request.body,
        redirect: 'manual',
      });

      const response = await fetch(backendRequest);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    }

    // Fallback to static SPA assets
    return env.ASSETS ? env.ASSETS.fetch(request) : fetch(request);
  },
};

