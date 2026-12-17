import { useState } from 'react';
import PortfolioView from './components/PortfolioView.jsx';
import UploadSection from './components/UploadSection.jsx';
import { parseResumeFile, parseSampleResume } from './services/api.js';

export default function App() {
  const [portfolio, setPortfolio] = useState(null);
  const [meta, setMeta] = useState(null);
  const [sourceFileName, setSourceFileName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileUpload(file) {
    setError('');
    setIsLoading(true);
    try {
      const result = await parseResumeFile(file);
      setPortfolio(result.data);
      setMeta(result.meta || null);
      setSourceFileName(result.fileName || file.name);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Unable to process this resume PDF.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleTrySample() {
    setError('');
    setIsLoading(true);
    try {
      const result = await parseSampleResume();
      setPortfolio(result.data);
      setMeta(result.meta || null);
      setSourceFileName(result.fileName || 'sample-resume-alex-sharma.pdf');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Unable to load sample resume.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setPortfolio(null);
    setMeta(null);
    setSourceFileName('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (portfolio) {
    return (
      <PortfolioView
        profile={portfolio}
        meta={meta}
        sourceFileName={sourceFileName}
        onReset={handleReset}
      />
    );
  }

  return (
    <UploadSection
      onFileSelect={handleFileUpload}
      onTrySample={handleTrySample}
      isLoading={isLoading}
      error={error}
      onClearError={() => setError('')}
    />
  );
}
