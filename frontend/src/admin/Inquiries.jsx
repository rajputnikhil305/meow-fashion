import { useEffect, useState } from 'react';
import { Mail, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Inquiries() {
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [tab, setTab] = useState('inquiries');

  const load = () => {
    api.get('/admin/inquiries').then(({ data }) => setMessages(data.messages || [])).catch(() => {});
    api.get('/admin/subscribers').then(({ data }) => setSubscribers(data.subscribers || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/admin/inquiries/${id}`, { status });
      toast.success('Inquiry status updated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Customer Inquiries &amp; Newsletter
          </h1>
          <p className="text-xs text-charcoal/65">
            Manage contact form messages and email subscribers
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('inquiries')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium ${
              tab === 'inquiries' ? 'bg-charcoal text-white' : 'bg-white text-charcoal'
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Inquiries ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('subscribers')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium ${
              tab === 'subscribers' ? 'bg-charcoal text-white' : 'bg-white text-charcoal'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Subscribers ({subscribers.length})
          </button>
        </div>
      </div>

      {tab === 'inquiries' ? (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="card-boutique p-8 text-center text-xs text-charcoal/60">
              No contact inquiries yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m._id} className="card-boutique space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-bold">{m.subject}</h3>
                    <p className="text-xs text-charcoal/65">
                      From: <strong>{m.name}</strong> ({m.email}) •{' '}
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <select
                    value={m.status}
                    onChange={(e) => updateStatus(m._id, e.target.value)}
                    className="input-boutique w-auto text-xs"
                  >
                    <option value="New">New</option>
                    <option value="Read">Read</option>
                    <option value="Replied">Replied</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
                <p className="rounded-xl bg-cream p-3 text-sm text-charcoal/85">{m.message}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="card-boutique divide-y divide-charcoal/10 overflow-hidden">
          {subscribers.length === 0 ? (
            <p className="p-8 text-center text-xs text-charcoal/60">No newsletter subscribers yet.</p>
          ) : (
            subscribers.map((s) => (
              <div key={s._id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="font-medium">{s.email}</span>
                <span className="text-xs text-charcoal/60">
                  {new Date(s.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
