import React from 'react';
import { Upload, File, CheckCircle, AlertCircle, Loader } from 'lucide-react';

interface FileUploadProps {
  onUpload: (file: File) => Promise<void>;
  accept?: string;
  label?: string;
  uploading?: boolean;
  error?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onUpload,
  accept = '.pdf,.csv,.xlsx,.xls',
  label = 'Upload Document',
  uploading = false,
  error,
}) => {
  const [dragOver, setDragOver] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setSuccess(false);
    await onUpload(file);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
      e.target.value = '';
    }
  };

  return (
    <div>
      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label={label}
      >
        {uploading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Loader size={28} className="spinner" style={{ color: 'var(--accent-green)' }} />
            <span className="body-text muted">Processing file…</span>
          </div>
        ) : success ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <CheckCircle size={28} style={{ color: 'var(--accent-green-light)' }} />
            <span className="body-text" style={{ color: 'var(--accent-green-light)' }}>Upload successful</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Upload size={28} style={{ color: 'var(--text-tertiary)' }} />
            <div>
              <p className="body-text" style={{ fontWeight: 500 }}>{label}</p>
              <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                Drag & drop or click to browse · PDF, CSV, Excel · Max 25MB
              </p>
            </div>
          </div>
        )}
        <input ref={inputRef} type="file" accept={accept} onChange={handleChange} style={{ display: 'none' }} />
      </div>
      {error && (
        <div className="alert alert-error" style={{ marginTop: 10 }}>
          <AlertCircle size={14} />
          {error}
        </div>
      )}
    </div>
  );
};

export const DocStatusIcon: React.FC<{ status: string }> = ({ status }) => {
  if (status === 'processed') return <CheckCircle size={13} style={{ color: 'var(--accent-green-light)' }} />;
  if (status === 'failed') return <AlertCircle size={13} style={{ color: 'var(--accent-red)' }} />;
  return <Loader size={13} style={{ color: 'var(--accent-amber)', animation: 'spin 1s linear infinite' }} />;
};

export const FileTypeIcon: React.FC<{ type: string }> = ({ type }) => {
  const colors: Record<string, string> = {
    pdf: '#A3483E', csv: '#347052', xlsx: '#2D5A8A', other: 'var(--text-tertiary)',
  };
  return <File size={14} style={{ color: colors[type] ?? colors.other }} />;
};

export default FileUpload;
