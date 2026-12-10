import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Home, ReportLost, ReportFound, Browse, Dashboard, MatchDetail, MyReports, ReportDetail } from './pages/index.js';
import { Navbar, Footer, DemoBanner } from './components/index.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <div className="bg-orb bg-orb-1" aria-hidden="true" />
      <div className="bg-orb bg-orb-2" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />
      <DemoBanner />
      <Navbar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/report-lost" element={<ReportLost />} />
          <Route path="/report-found" element={<ReportFound />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/report/:id" element={<ReportDetail />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/matches/:lostId/:foundId" element={<MatchDetail />} />
          <Route path="/my-reports" element={<MyReports />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
