import { useEffect, useState } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { Bell } from 'lucide-react';
import { getForecast } from './services/weatherService';

const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales: { 'en-IN': enIN } });
const colors = { Religious: '#7c3aed', Cultural: '#ea580c', Food: '#2563eb', Other: '#1f5c38' };
const day = (d) => format(d, 'yyyy-MM-dd');
const at = (e, t) => new Date(`${e.date}T${t}`);
const blank = (date) => ({ name: '', description: '', date, start: '09:00', end: '10:00', location: '', category: 'Cultural', priority: 'Medium', lead: '1440', custom: '' });
const remindAt = (e) => e.lead === 'custom' ? new Date(e.custom)
  : e.lead === 'day' ? at(e, '08:00') : new Date(at(e, e.start) - e.lead * 60000);
const load = () => { try { return JSON.parse(localStorage.getItem('festivals')) || []; } catch { return []; } };

export default function App() {
  const [events, setEvents] = useState(load);
  const [form, setForm] = useState(blank(day(new Date())));
  const [view, setView] = useState('month');
  const [date, setDate] = useState(new Date());
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => localStorage.setItem('festivals', JSON.stringify(events)), [events]);

  // Checks while the app is open. The sent flag stops duplicates.
  useEffect(() => {
    const check = () => setEvents((list) => {
      const due = list.filter((e) => !e.sent && remindAt(e) <= new Date());
      if (!due.length) return list;
      if (window.Notification?.permission === 'granted')
        due.forEach((e) => { try { new Notification(e.name, { body: `${e.date} at ${e.start}`, tag: e.id }); } catch {} });
      return list.map((e) => due.some((d) => d.id === e.id) ? { ...e, sent: true } : e);
    });
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, [events.length]);

  const set = (k) => (ev) => setForm({ ...form, [k]: ev.target.value });
  const open = (f) => { setForm(f); setWeather(null); setError(''); };

  const save = (ev) => {
    ev.preventDefault();
    if (form.end <= form.start) return setError('End time must be after start time.');
    if (form.lead === 'custom' && !form.custom) return setError('Choose the reminder date and time.');
    const item = { ...form, id: form.id || crypto.randomUUID(), sent: false };
    setEvents([...events.filter((e) => e.id !== item.id), item]);
    open(blank(form.date));
  };

  const check = async () => {
    setError(''); setWeather('loading');
    try { setWeather(await getForecast(form.location, form.date)); }
    catch (e) { setWeather(null); setError(e.message); }
  };

  const upcoming = events.filter((e) => at(e, e.end) >= new Date()).sort((a, b) => at(a, a.start) - at(b, b.start));

  return (
    <main className="max-w-6xl mx-auto p-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
      <header className="lg:col-span-2 flex flex-wrap justify-between items-center gap-2">
        <h1 className="text-2xl font-bold">Festival Planner</h1>
        <button className="btn flex gap-2" onClick={() => window.Notification ? Notification.requestPermission() : setError('This browser has no notifications.')}>
          <Bell size={18} /> Allow notifications
        </button>
        <p className="w-full">{events.length} festivals, {upcoming.length} upcoming{upcoming[0] && `. Next: ${upcoming[0].name} on ${upcoming[0].date}`}</p>
      </header>

      <section className="card cal min-w-0">
        <Calendar localizer={localizer} culture="en-IN" selectable longPressThreshold={50}
          views={['month', 'week', 'day']} view={view} onView={setView} date={date} onNavigate={setDate}
          events={events.map((e) => ({ title: e.name, start: at(e, e.start), end: at(e, e.end), item: e }))}
          onSelectSlot={(s) => open(blank(day(s.start)))}
          onSelectEvent={(e) => open(e.item)}
          eventPropGetter={(e) => ({ style: { background: colors[e.item.category] } })} />
      </section>

      <form onSubmit={save} className="card grid gap-2 content-start">
        <h2 className="font-semibold">{form.id ? 'Edit festival' : 'Add festival'}</h2>
        <input required placeholder="Festival name" value={form.name} onChange={set('name')} />
        <textarea placeholder="Description" value={form.description} onChange={set('description')} />
        <input required type="date" value={form.date} onChange={set('date')} />
        <div className="flex gap-2">
          <input required type="time" aria-label="Start time" value={form.start} onChange={set('start')} />
          <input required type="time" aria-label="End time" value={form.end} onChange={set('end')} />
        </div>
        <input required placeholder="Town or city" value={form.location} onChange={set('location')} />
        <select aria-label="Category" value={form.category} onChange={set('category')}>{Object.keys(colors).map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Priority" value={form.priority} onChange={set('priority')}><option>Low</option><option>Medium</option><option>High</option></select>
        <select aria-label="Reminder" value={form.lead} onChange={set('lead')}>
          <option value="day">On the day, 8 AM</option><option value="15">15 minutes before</option><option value="30">30 minutes before</option>
          <option value="60">1 hour before</option><option value="1440">1 day before</option><option value="10080">1 week before</option><option value="custom">Custom</option>
        </select>
        {form.lead === 'custom' && <input type="datetime-local" value={form.custom} onChange={set('custom')} />}
        <button className="btn">Save festival</button>
        <button type="button" className="underline" disabled={!form.location || weather === 'loading'} onClick={check}>Check weather</button>
        {form.id && <button type="button" className="text-red-700" onClick={() => { setEvents(events.filter((e) => e.id !== form.id)); open(blank(form.date)); }}>Delete festival</button>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {weather === 'loading' && <p>Loading forecast…</p>}
        {weather?.sky && <div className="bg-green-50 rounded-lg p-3">
          <b>{weather.sky}, {weather.place}</b>
          <p>{weather.min}–{weather.max} °C, rain {weather.rain}%, humidity {weather.humidity}%, wind {weather.wind} km/h</p>
          {weather.tips.map((t) => <p key={t}>{t}</p>)}
          <small>Data: Open-Meteo</small>
        </div>}
      </form>

      <section className="card lg:col-span-2">
        <h2 className="font-semibold">Reminders</h2>
        {!events.length && <p>No festivals yet. Tap a date to add one.</p>}
        {events.map((e) => <button key={e.id} className="block text-left py-1" onClick={() => open(e)}>
          {e.name}, {e.date}: {e.sent ? 'Reminder due (completed)' : `Upcoming, ${remindAt(e).toLocaleString('en-IN')}`}
        </button>)}
      </section>
    </main>
  );
}
