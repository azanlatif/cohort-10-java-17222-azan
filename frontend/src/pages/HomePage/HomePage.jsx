import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import Navbar from '../../layout/Navbar';
import ContactModal from '../../components/contacts/ContactModal';
import ContactProfileModal from '../../components/contacts/ContactProfileModal';
import { getUserName } from '../../Utils/auth';
import { getErrorMessage } from '../../Utils/ErrorMessage';
import useAuthStore from '../../store/useAuthStore';
import { createContact, getAllContacts } from '../../Services/ContactService';

const HomePage = () => {
  const user = useAuthStore((state) => state.user);

  const [storedName] = useState(() => {
    try {
      return getUserName() || 'Guest';
    } catch {
      return 'Guest';
    }
  });
  const userName = user?.name || storedName;

  const [contacts, setContacts] = useState([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profileContact, setProfileContact] = useState(null);

  const loadContacts = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAllContacts(0, 100);
      setContacts(data.contacts || []);
      setTotalContacts(data.totalElements ?? (data.contacts || []).length);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    getAllContacts(0, 100)
      .then((data) => {
        if (active) {
          setContacts(data.contacts || []);
          setTotalContacts(data.totalElements ?? (data.contacts || []).length);
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveContact = async (formData) => {
    try {
      await createContact(formData);
      toast.success('Contact added successfully');
      setIsModalOpen(false);
      await loadContacts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sortedContacts = [...contacts].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  const filteredContacts = normalizedQuery
    ? sortedContacts.filter((contact) => {
        const fields = [
          contact.name,
          contact.firstName,
          contact.lastName,
          contact.title,
          contact.email,
          contact.phone,
          contact.address,
          ...(contact.emails || []).map((e) => e.email),
          ...(contact.phones || []).map((p) => p.phone),
        ];
        return fields
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(normalizedQuery));
      })
    : sortedContacts.slice(0, 5);

  const formatDate = (dateValue) => {
    if (!dateValue) return '-';
    return new Date(dateValue).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Welcome Section */}
        <section className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {userName}!
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Here is a quick overview of your contacts.
            </p>
          </div>

          <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-6">
            <p className="text-sm text-slate-500">Total Contacts</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">
              {loading ? '...' : totalContacts}
            </p>
          </div>
        </section>

        {error && (
          <div className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Quick Actions */}
        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Quick Actions
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              + Add New Contact
            </button>
            <Link
              to="/contacts"
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 transition"
            >
              View All Contacts
            </Link>
            <Link
              to="/profile"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              Manage Profile
            </Link>
          </div>
        </section>

        {/* Recent Contacts */}
        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {normalizedQuery ? 'Search Results' : 'Recent Contacts'}
            </h2>
            <div className="flex items-center gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contacts..."
                className="w-full sm:w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
              />
              <Link
                to="/contacts"
                className="whitespace-nowrap text-sm font-medium text-indigo-600 hover:text-indigo-800"
              >
                Show All
              </Link>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading contacts...</p>
          ) : filteredContacts.length === 0 ? (
            <p className="text-sm text-slate-500">
              {normalizedQuery
                ? 'No contacts match your search.'
                : 'No contacts yet. Click "Add New Contact" to get started.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium">Email</th>
                    <th className="py-2 pr-4 font-medium">Phone</th>
                    <th className="py-2 font-medium">Added</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.map((contact) => (
                    <tr
                      key={contact.id}
                      onClick={() => setProfileContact(contact)}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {[contact.firstName, contact.lastName].filter(Boolean).join(' ').trim() ||
                          contact.name}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {contact.emails?.[0]?.email || contact.email || '-'}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {contact.phones?.[0]?.phone || contact.phone || '-'}
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {formatDate(contact.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <ContactProfileModal
        isOpen={Boolean(profileContact)}
        contact={profileContact}
        onClose={() => setProfileContact(null)}
      />

      <ContactModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={null}
        onSubmit={handleSaveContact}
      />
    </div>
  );
};

export default HomePage;
