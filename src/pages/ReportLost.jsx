import React from 'react';
import { FileSearch } from 'lucide-react';
import ReportForm from '../components/ReportForm.jsx';

export default function ReportLost() {
  return (
    <>
      <div className="section-head" style={{ marginBottom: 26 }}>
        <div className="section-eyebrow"><FileSearch size={12} /> Lost something</div>
        <h1 className="section-title">Report a <span className="accent">Lost Item</span></h1>
        <p className="section-desc">
          The more detail you give, the better the matching engine can work for you. Private clues stay hidden and
          are used only to verify whoever claims to have found your item.
        </p>
      </div>
      <div className="glass" style={{ maxWidth: 860, margin: '0 auto', padding: '28px 28px 30px' }}>
        <ReportForm type="lost" />
      </div>
    </>
  );
}
