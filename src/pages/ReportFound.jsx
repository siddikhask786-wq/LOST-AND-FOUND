import React from 'react';
import { Camera } from 'lucide-react';
import ReportForm from '../components/ReportForm.jsx';

export default function ReportFound() {
  return (
    <>
      <div className="section-head" style={{ marginBottom: 26 }}>
        <div className="section-eyebrow"><Camera size={12} /> Found something</div>
        <h1 className="section-title">Report a <span className="accent">Found Item</span></h1>
        <p className="section-desc">
          Thank you for helping an item find its way home. Describe what you saw — the owner will still have to
          prove ownership through private verification before the item is handed over.
        </p>
      </div>
      <div className="glass" style={{ maxWidth: 860, margin: '0 auto', padding: '28px 28px 30px' }}>
        <ReportForm type="found" />
      </div>
    </>
  );
}
