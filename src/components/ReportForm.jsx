import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, ShieldCheck, Lock, BadgeCheck, PartyPopper } from 'lucide-react';
import { Field, PhotoUpload } from './index.jsx';
import { addReport } from '../lib/store.js';
import { validContact } from '../lib/utils.js';

const CATEGORIES = [
  'Electronics', 'Bags', 'Accessories', 'Documents', 'Keys',
  'Clothing', 'Jewellery', 'Pets', 'Sports Gear', 'Other',
];

const BASE = {
  ownerName: '',
  contact: '',
  itemName: '',
  category: '',
  colour: '',
  brand: '',
  dateTime: '',
  location: '',
  description: '',
  visibleMarks: '',
  privateClues: [{ label: '', answer: '' }],
};

export default function ReportForm({ type }) {
  const isLost = type === 'lost';
  const navigate = useNavigate();
  const [form, setForm] = useState(BASE);
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));
  const setClue = (i, k) => (e) => setForm((f) => ({
    ...f,
    privateClues: f.privateClues.map((c, idx) => (idx === i ? { ...c, [k]: e.target.value } : c)),
  }));

  function validate() {
    const errs = {};
    if (!form.ownerName.trim()) errs.ownerName = 'Please enter your full name.';
    if (!form.contact.trim()) errs.contact = 'A contact is required for verification.';
    else if (!validContact(form.contact)) errs.contact = 'Enter a valid email or phone number.';
    if (!form.itemName.trim()) errs.itemName = 'What was the item?';
    if (!form.category) errs.category = 'Choose a category.';
    if (!form.colour.trim()) errs.colour = 'Colour helps matching a lot.';
    if (!form.location.trim()) errs.location = 'Where did it happen?';
    if (!form.dateTime) errs.dateTime = 'When did it happen?';
    if (form.description.trim().length < 20) errs.description = 'At least 20 characters, please — details drive matching.';
    if (isLost) {
      const valid = form.privateClues.filter((c) => c.label.trim() && c.answer.trim());
      if (!valid.length) errs.privateClues = 'At least one private identification clue is required to verify ownership later.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    const report = addReport(type, { ...form, photo });
    setDone(report);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (done) {
    return (
      <div className="glass success-hero" style={{ maxWidth: 620, margin: '30px auto' }}>
        <div className="big"><PartyPopper size={38} /></div>
        <h2 className="section-title" style={{ fontSize: 26 }}>Report submitted</h2>
        <p className="section-desc">
          {isLost
            ? 'Your lost item is now Searching. If a matching found report appears, it will show on the Match Dashboard with a similarity score.'
            : 'Thank you for being a good citizen! The item is now Waiting for Possible Match, and the owner — if they report it — will be verified privately before any handover.'}
        </p>
        <div className="row" style={{ justifyContent: 'center', margin: '18px 0' }}>
          <span className="chip violet" style={{ fontSize: 13, padding: '8px 15px' }}>Report ID: <b style={{ marginLeft: 6 }}>{done.id}</b></span>
          <span className="chip green" style={{ fontSize: 13, padding: '8px 15px' }}><BadgeCheck size={13} /> {done.status}</span>
        </div>
        <div className="notice info" style={{ textAlign: 'left' }}>
          <Lock size={15} />
          <span>
            Your contact details and {isLost ? 'private identification clues' : 'personal information'} are stored privately — they never
            appear in public listings and are only used for verification and handover coordination.
          </span>
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <button className="btn primary" onClick={() => navigate(`/report/${done.id}`)}>View report</button>
          <button className="btn ghost" onClick={() => navigate(isLost ? '/report-found' : '/report-lost')}>
            {isLost ? 'Also found something?' : 'Also lost something?'}
          </button>
          <button className="btn ghost" onClick={() => navigate('/dashboard')}>Match Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field label="Full name" required error={errors.ownerName}>
          <input value={form.ownerName} onChange={set('ownerName')} placeholder={isLost ? 'Your name' : 'Finder’s name'} />
        </Field>
        <Field label="Contact (email or phone)" required error={errors.contact} hint="Kept private — used only for verification &amp; handover.">
          <input value={form.contact} onChange={set('contact')} placeholder="you@mail.com or +1 555 0100" />
        </Field>

        <Field label="Item name" required error={errors.itemName}>
          <input value={form.itemName} onChange={set('itemName')} placeholder={isLost ? 'e.g. HP Pavilion Laptop' : 'e.g. Silver laptop'} />
        </Field>
        <Field label="Category" required error={errors.category}>
          <select value={form.category} onChange={set('category')}>
            <option value="">Select category…</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>

        <Field label="Colour" required error={errors.colour}>
          <input value={form.colour} onChange={set('colour')} placeholder="e.g. Silver / navy blue" />
        </Field>
        <Field label="Brand" error={errors.brand} hint="Optional but improves matching.">
          <input value={form.brand} onChange={set('brand')} placeholder="e.g. HP, Fossil, Nike" />
        </Field>

        <Field label={isLost ? 'Lost date &amp; time' : 'Found date &amp; time'} required error={errors.dateTime}>
          <input type="datetime-local" value={form.dateTime} onChange={set('dateTime')} />
        </Field>
        <Field label={isLost ? 'Lost location' : 'Found location'} required error={errors.location}>
          <input value={form.location} onChange={set('location')} placeholder="e.g. Central Library, 2nd floor" />
        </Field>

        <Field label="Item photo" span={2} hint="Compared side-by-side on the Match Dashboard.">
          <PhotoUpload value={photo} onChange={setPhoto} />
        </Field>

        <Field label="Detailed description" required error={errors.description} span={2} hint="Distinctive details (stickers, dents, contents) make matches far more likely.">
          <textarea value={form.description} onChange={set('description')} rows={4} placeholder="Describe the item and the circumstances…" />
        </Field>

        <Field label="Visible identification marks" span={2} hint="Marks anyone could see from outside — not secret clues.">
          <input value={form.visibleMarks} onChange={set('visibleMarks')} placeholder="e.g. blue sticker on lid, dent near USB port" />
        </Field>

        {isLost && (
          <Field label="Private identification clues (hidden from public)" required error={errors.privateClues} span={2}
            hint="These questions will be asked to anyone claiming your item. Only you know the answers.">
            <div className="col" style={{ gap: 10 }}>
              {form.privateClues.map((c, i) => (
                <div key={i} className="quiz-question" style={{ background: 'rgba(139,92,246,0.06)' }}>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <input
                      value={c.label} onChange={setClue(i, 'label')}
                      placeholder={`Question ${i + 1}: e.g. What is engraved on the back?`}
                      style={{ flex: 1, background: 'rgba(6,10,26,0.55)', border: '1px solid var(--stroke-soft)', borderRadius: 10, padding: '9px 12px', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13 }}
                    />
                    <input
                      value={c.answer} onChange={setClue(i, 'answer')}
                      placeholder="Secret answer"
                      style={{ flex: 1, background: 'rgba(6,10,26,0.55)', border: '1px solid var(--stroke-soft)', borderRadius: 10, padding: '9px 12px', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13 }}
                    />
                  </div>
                </div>
              ))}
              {form.privateClues.length < 4 && (
                <button type="button" className="btn sm ghost" style={{ alignSelf: 'flex-start' }}
                  onClick={() => setForm((f) => ({ ...f, privateClues: [...f.privateClues, { label: '', answer: '' }] }))}>
                  + Add another clue
                </button>
              )}
            </div>
          </Field>
        )}
      </div>

      <div className="notice info mt24">
        <ShieldCheck size={15} />
        <span>
          {isLost
            ? 'Your private clues power the ownership verification: a claimant must answer them correctly, and a human review follows, before any handover is authorised.'
            : 'Your contact details stay private. The platform will only connect you with a verified owner of the item, never publicly.'}
        </span>
      </div>

      <div className="row mt24" style={{ justifyContent: 'flex-end' }}>
        <button type="submit" className="btn primary lg"><Send size={16} /> Submit {isLost ? 'Lost' : 'Found'} Report</button>
      </div>
    </form>
  );
}
