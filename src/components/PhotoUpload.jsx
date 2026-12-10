import React, { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

/**
 * Photo upload with preview. In demo mode the image is kept as a data-URL in
 * the browser (a real deployment would upload to Supabase Storage).
 */
export default function PhotoUpload({ value, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (jpg, png, webp).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Image must be under 3 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => onChange?.(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
      {value ? (
        <div className="photo-preview">
          <img src={value} alt="Uploaded item preview" />
          <button
            type="button"
            className="photo-remove"
            onClick={() => {
              onChange?.(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            aria-label="Remove photo"
          >
            <X size={13} />
          </button>
        </div>
      ) : (
        <button type="button" className="photo-drop" onClick={() => inputRef.current?.click()}>
          <ImagePlus size={26} color="#a78bfa" />
          <b>Upload item photo</b>
          <span className="small muted" style={{ fontWeight: 400 }}>
            Click to browse — jpg / png, up to 3 MB
          </span>
        </button>
      )}
      {error ? <span className="error" style={{ color: '#f87171', fontSize: 11.5, display: 'block', marginTop: 6 }}>{error}</span> : null}
    </div>
  );
}
