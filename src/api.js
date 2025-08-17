const BASE_URL = 'localhost:8000'

async function http(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
  })
  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json() : await res.text()
  if (!res.ok) {
    const msg = typeof data === 'string' ? data : data?.detail || res.statusText
    throw new Error(msg)
  }
  return data
}

export function health() {
  return http('GET', '/health')
}

export function createTranscript({ title, text }) {
  return http('POST', '/api/transcripts', { title, text })
}

export function uploadPdf({ title, file }) {
  const fd = new FormData()
  fd.append('title', title)
  fd.append('file', file)
  return http('POST', '/api/transcripts/upload_pdf', fd)
}

export function getTranscript(id) {
  return http('GET', `/api/transcripts/${id}`)
}

export function createSummary({ transcript_id, instruction }) {
  return http('POST', '/api/summaries', { transcript_id, instruction })
}

export function getSummary(id) {
  return http('GET', `/api/summaries/${id}`)
}

export function updateSummary(id, content) {
  return http('PATCH', `/api/summaries/${id}`, { content })
}

export function shareSummary(id, { recipients, subject, message }) {
  return http('POST', `/api/summaries/${id}/share`, { recipients, subject, message })
}
