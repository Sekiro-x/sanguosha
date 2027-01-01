export function newRequestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
}

export async function request(path, {data, token, requestId} = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (requestId) headers['Idempotency-Key'] = requestId;
  if (data) headers['Content-Type'] = 'application/json';
  const options = {method: data ? 'POST' : 'GET', headers, cache: 'no-store', body: data ? JSON.stringify(data) : undefined};
  const tries = requestId ? 2 : 1;
  for (let i = 0; i < tries; i++) {
    let response, result;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        response = await fetch(path, {...options, signal: controller.signal});
        result = await response.json();
      } finally { clearTimeout(timer); }
    } catch {
      if (i + 1 < tries) continue;
      throw new Error('暂时连不上房主的电脑，请检查 Wi-Fi 后重试。');
    }
    if (response.ok) return result;
    throw Object.assign(new Error(result.error || '操作未完成，请重试。'), {status:response.status});
  }
}
