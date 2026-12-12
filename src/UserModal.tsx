import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Language, Person, Role } from './types';
import type { Dictionary } from './translations';
import { courseLabel } from './translations';

interface UserModalProps {
  person: Person | null;
  language: Language;
  t: Dictionary;
  onClose: () => void;
  onSave: (person: Person) => void;
}

const emptyPerson = (): Person => ({
  id: crypto.randomUUID(),
  name: '',
  phone: '',
  course: '',
  group: '',
  role: 'student',
  enrollmentDate: (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })(),
});

export default function UserModal({ person, language, t, onClose, onSave }: UserModalProps) {
  const [form, setForm] = useState<Person>(person ?? emptyPerson());
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(person ?? emptyPerson());
    setError('');
  }, [person]);

  const update = (key: keyof Person, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missingFields = [
      !form.name.trim() ? t.name : '',
      !form.phone.trim() ? t.phone : '',
      !form.course ? t.course : '',
      !form.group.trim() ? t.group : '',
    ].filter(Boolean);
    if (missingFields.length) {
      setError(missingFields.join(' · '));
      return;
    }
    onSave({ ...form, name: form.name.trim(), phone: form.phone.trim() });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="user-modal surface-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{t.subtitle}</span>
            <h2 id="modal-title">{person ? t.edit : t.addPerson}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t.cancel}><X size={19} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>{t.name}<input autoFocus value={form.name} onChange={(e) => update('name', e.target.value)} /></label>
            <label>{t.phone}<input value={form.phone} onChange={(e) => update('phone', e.target.value)} /></label>
            <label>{t.course}
              <select value={form.course} onChange={(e) => update('course', e.target.value)}>
                <option value="" disabled>{t.selectCourse}</option>
                <option value="Frontend">{courseLabel('Frontend', language)}</option><option value="English">{courseLabel('English', language)}</option><option value="Math">{courseLabel('Math', language)}</option><option value="Design">{courseLabel('Design', language)}</option>
              </select>
            </label>
            <label>{t.group}<input value={form.group} onChange={(e) => update('group', e.target.value)} /></label>
            <label>{t.role}
              <select value={form.role} onChange={(e) => update('role', e.target.value as Role)}>
                <option value="student">{t.roleStudent}</option><option value="teacher">{t.roleTeacher}</option>
              </select>
            </label>
            <label>{t.enrollmentDate}<input type="date" value={form.enrollmentDate} onChange={(e) => update('enrollmentDate', e.target.value)} /></label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>{t.cancel}</button>
            <button type="submit" className="button button-primary">{t.save}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
