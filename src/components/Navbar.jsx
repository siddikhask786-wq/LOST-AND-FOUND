import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Search, ScanSearch, LayoutDashboard, FolderOpen, FilePlus2, Menu, Fingerprint, Boxes } from 'lucide-react';

const links = [
  { to: '/browse', label: 'Reports', icon: FolderOpen },
  { to: '/dashboard', label: 'AI Match', icon: ScanSearch },
  { to: '/my-reports', label: 'My Reports', icon: Fingerprint },
  { to: '/#how', label: 'How It Works', icon: Boxes, hash: true },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="navbar">
      <Link to="/" className="brand" onClick={() => setOpen(false)}>
        <div className="brand-badge"><Search size={22} strokeWidth={2.4} /></div>
        <div>
          <div className="brand-name">LOST <span>&amp; FOUND</span> DETECTIVE</div>
          <div className="brand-tag">Let's Find Its Way Home</div>
        </div>
      </Link>
      <nav className={open ? 'nav-links open' : 'nav-links'}>
        {links.map((l) =>
          l.hash ? (
            <a key={l.to} href={l.to} className="nav-link" onClick={() => setOpen(false)}>
              <l.icon size={15} /> {l.label}
            </a>
          ) : (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={() => setOpen(false)}>
              <l.icon size={15} /> {l.label}
            </NavLink>
          )
        )}
        <Link to="/report-lost" className="nav-link nav-cta" onClick={() => setOpen(false)}>
          <FilePlus2 size={15} /> Report Item
        </Link>
      </nav>
      <button className="nav-burger" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
        <Menu size={18} />
      </button>
    </header>
  );
}
