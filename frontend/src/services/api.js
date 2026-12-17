const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Performs fast client-side file checks before sending the PDF over the network.
 */
export function validatePdfFile(file) {
  if (!file) {
    return 'Please select a PDF resume file.';
  }

  const isPdfName = /\.pdf$/i.test(file.name || '');
  const isPdfType =
    !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';

  if (!isPdfName || !isPdfType) {
    return 'Unsupported file type. Only PDF (.pdf) resumes are allowed.';
  }

  if (file.size === 0) {
    return 'The selected PDF file is empty.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`;
  }

  return null;
}

/**
 * Uploads a PDF file to the backend parser and returns the structured portfolio response.
 */
export async function parseResumeFile(file) {
  const validationError = validatePdfFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();
  formData.append('resume', file);

  const response = await fetch('/api/parse-resume', {
    method: 'POST',
    body: formData,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const serverMessage =
      payload?.error?.message || `Failed to parse resume (HTTP ${response.status}).`;
    throw new Error(serverMessage);
  }

  return payload;
}

/**
 * Fetches the anonymized sample PDF from the backend and parses it through the exact
 * same upload pipeline as a user-selected file.
 */
export async function parseSampleResume() {
  const response = await fetch('/api/sample-resume');
  if (!response.ok) {
    throw new Error('Could not load the sample resume PDF from the server.');
  }

  const blob = await response.blob();
  const sampleFile = new File([blob], 'sample-resume-alex-sharma.pdf', {
    type: 'application/pdf',
  });

  return parseResumeFile(sampleFile);
}
