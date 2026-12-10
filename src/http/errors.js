export function handleHttpError(error, _request, response, next) {
  if (response.headersSent) return next(error);

  if (error.type === 'entity.too.large') {
    return response.status(413).json({ error: 'Request body is too large' });
  }
  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Request body must be valid JSON' });
  }
  if (error instanceof URIError) {
    return response.status(400).json({ error: 'Invalid request path' });
  }
  if (error.status === 404) {
    return response.status(404).json({ error: 'Not found' });
  }

  return response.status(500).json({ error: 'An unexpected server error occurred' });
}
