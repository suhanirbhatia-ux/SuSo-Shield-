const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

async function parseErrorMessage(response) {
  try {
    const body = await response.json();
    if (body?.error?.message) {
      return body.error.code
        ? `${body.error.code}: ${body.error.message}`
        : body.error.message;
    }
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
  } catch {
    // Fallback to HTTP status below
  }
  return `Request failed with HTTP ${response.status}`;
}

function validateAnalysisResponse(data) {
  if (
    !data ||
    typeof data.analysis_id !== 'string' ||
    !data.analysis_id ||
    typeof data.risk_score !== 'number'
  ) {
    throw new Error('Invalid analysis response from server.');
  }
  return data;
}

/**
 * Checks backend health via GET /api/health.
 * Expects { status: "ok" }.
 */
export async function checkHealth() {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    return { ok: false, status: response.status, data: null, error: message };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const isHealthy = data?.status === 'ok';
  return {
    ok: isHealthy,
    status: response.status,
    data,
  };
}

/**
 * Analyses an uploaded .eml file via POST /api/analyze/upload.
 * Sends FormData with field "file" without manually setting Content-Type.
 */
export async function analyzeUpload(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/analyze/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const data = await response.json();
  return validateAnalysisResponse(data);
}

/**
 * Analyses raw email text via POST /api/analyze/text.
 */
export async function analyzeText(rawEmail) {
  const response = await fetch(`${API_BASE_URL}/api/analyze/text`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ raw_email: rawEmail }),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const data = await response.json();
  return validateAnalysisResponse(data);
}

/**
 * Downloads the PDF report via GET /api/report/{analysis_id}.
 * Triggers browser download as PhishLens_Report_{analysisId}.pdf.
 */
export async function downloadReport(analysisId) {
  const response = await fetch(
    `${API_BASE_URL}/api/report/${encodeURIComponent(analysisId)}`,
    {
      method: 'GET',
    }
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `PhishLens_Report_${analysisId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
