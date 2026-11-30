import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { ArrowLeft, Download } from 'lucide-react';

interface ReportSection { title: string; content: string; order: number; }
interface Report {
  _id: string; title: string; status: string; createdAt: string;
  sections: ReportSection[];
  deal: { name: string; acquirer: string; target: string; };
  metadata: { periodsAnalyzed: string[]; findingsCount: number; risksCount: number; generatedAt: string; };
}

const renderContent = (content: string) => {
  const lines = content.split('\n');
  return lines.map((line, i) => {
    if (line.startsWith('**') && line.endsWith('**') && !line.includes(' ')) {
      return <strong key={i}>{line.slice(2, -2)}</strong>;
    }
    // Bold inline
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts = line.split(boldRegex);
    const rendered = parts.map((part, j) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part);
    if (line.startsWith('> **')) return (
      <div key={i} style={{ background: 'var(--accent-amber-pale)', border: '1px solid #E8C990', borderRadius: 4, padding: '10px 14px', margin: '8px 0', fontSize: 12.5, color: 'var(--accent-amber)' }}>
        {rendered}
      </div>
    );
    if (line.startsWith('- ')) {
      const bulletContent = line.slice(2);
      const bulletParts = bulletContent.split(boldRegex);
      const bulletRendered = bulletParts.map((part, j) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part);
      return <li key={i} style={{ fontSize: 13.5, marginBottom: 4 }}>{bulletRendered}</li>;
    }
    if (line === '') return <br key={i} />;
    return <p key={i} style={{ fontSize: 13.5, lineHeight: 1.65, marginBottom: 6 }}>{rendered}</p>;
  });
};

const ReportDetailPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId) return;
    // Try fetching from generic report endpoint
    api.get(`/deals/reports/${reportId}`)
      .then(r => setReport(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [reportId]);

  const handleDownloadTxt = () => {
    if (!report) return;
    const text = [
      report.title,
      '='.repeat(report.title.length),
      '',
      ...report.sections.sort((a, b) => a.order - b.order).map(s => [
        s.title,
        '-'.repeat(s.title.length),
        s.content,
        '',
      ].join('\n')),
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner spinner-lg" />
    </div>
  );

  if (!report) return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        <ArrowLeft size={13} /> Back
      </button>
      <div className="card">
        <div className="empty-state">
          <p className="empty-state-title">Report not found</p>
        </div>
      </div>
    </div>
  );

  const sortedSections = [...report.sections].sort((a, b) => a.order - b.order);

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={13} /> Back
        </button>
        <button className="btn btn-secondary btn-sm" onClick={handleDownloadTxt}>
          <Download size={13} /> Download (.txt)
        </button>
      </div>

      {/* Report header */}
      <div style={{ borderBottom: '2px solid var(--accent-green)', paddingBottom: 20, marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, fontWeight: 500, color: 'var(--text-primary)', letterSpacing: -0.5, marginBottom: 10 }}>
          {report.title}
        </h1>
        <div style={{ display: 'flex', gap: 24, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <span>{report.metadata.periodsAnalyzed?.length ?? 0} periods analyzed</span>
          <span>{report.metadata.findingsCount} findings</span>
          <span>{report.metadata.risksCount} risks</span>
          <span>Generated {new Date(report.metadata.generatedAt || report.createdAt).toLocaleDateString()}</span>
        </div>
        <div style={{ marginTop: 12 }} className="alert alert-warning">
          <span style={{ fontSize: 12, lineHeight: 1.5 }}>
            This report is based on user-provided data and should not be treated as investment advice or a complete due diligence. All figures require independent verification.
          </span>
        </div>
      </div>

      {/* Sections */}
      {sortedSections.map((section, i) => (
        <div key={i} style={{ marginBottom: 36 }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, fontWeight: 500, color: 'var(--accent-green)', marginBottom: 16, paddingBottom: 8, borderBottom: '1px solid var(--border-light)' }}>
            {section.title}
          </h2>
          <div style={{ lineHeight: 1.7 }}>
            {renderContent(section.content)}
          </div>
        </div>
      ))}

      <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 20, marginTop: 20, fontSize: 11.5, color: 'var(--text-tertiary)', textAlign: 'center' }}>
        DealScope — M&A Intelligence Workspace · Report generated on {new Date(report.createdAt).toLocaleDateString()}
      </div>
    </div>
  );
};

export default ReportDetailPage;
