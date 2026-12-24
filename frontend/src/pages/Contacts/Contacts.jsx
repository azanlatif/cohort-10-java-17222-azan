
import { useEffect, useState } from "react";

import Navbar from "../../layout/Navbar";
import ContactTable from "../../components/contacts/ContactTable";
import ContactModal from "../../components/contacts/ContactModal";
import ContactProfileModal from "../../components/contacts/ContactProfileModal";
import DeleteConfirmDialog from "../../components/contacts/DeleteConfirmDialog";

import {
    getAllContacts,
    createContact,
    updateContact,
    deleteContact,
} from "../../Services/ContactService";

function Contacts() {
    const [contacts, setContacts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedContact, setSelectedContact] = useState(null);
    const [profileContact, setProfileContact] = useState(null);

    const [contactToDelete, setContactToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch contacts from backend
    const fetchContacts = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getAllContacts(0, 50);

            setContacts(data.contacts || []);
        } catch (err) {
            setError("Unable to load contacts. Please try again.");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;

        getAllContacts(0, 50)
            .then((data) => {
                if (active) {
                    setContacts(data.contacts || []);
                }
            })
            .catch((err) => {
                if (active) {
                    setError("Unable to load contacts. Please try again.");
                }
                console.error(err);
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

    // Open Add Contact modal
    const handleAdd = () => {
        setSelectedContact(null);
        setIsModalOpen(true);
    };

    // Open Edit Contact modal
    const handleEdit = (contact) => {
        setSelectedContact(contact);
        setIsModalOpen(true);
    };

    // Create or Update contact
    const handleSave = async (formData) => {
        try {
            if (selectedContact) {
                await updateContact(selectedContact.id, formData);
            } else {
                await createContact(formData);
            }

            setIsModalOpen(false);
            setSelectedContact(null);

            await fetchContacts();
        } catch (err) {
            console.error("Save contact error:", err);
            setError(
                err.response?.data?.message || "Unable to save contact."
            );
        }
    };

    // Delete contact
    const handleDelete = async () => {
        if (!contactToDelete) return;

        try {
            setDeleting(true);

            await deleteContact(contactToDelete.id);

            setContactToDelete(null);

            await fetchContacts();
        } catch (err) {
            console.error("Delete contact error:", err);
            setError(
                err.response?.data?.message || "Unable to delete contact."
            );
        } finally {
            setDeleting(false);
        }
    };

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredContacts = normalizedQuery
        ? contacts.filter((contact) => {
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
        : contacts;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
            <Navbar />

            <main className="max-w-5xl w-full mx-auto px-4 py-8">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">My Contacts</h1>
                        <p className="text-gray-500">
                            Manage your contacts in one place.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search contacts..."
                            className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-blue-500"
                        />
                        <button
                            onClick={handleAdd}
                            className="whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-white"
                        >
                            + Add Contact
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 rounded bg-red-100 p-3 text-red-700">
                        {error}
                    </div>
                )}

                {loading ? (
                    <p>Loading contacts...</p>
                ) : (
                    <ContactTable
                        contacts={filteredContacts}
                        onView={setProfileContact}
                        onEdit={handleEdit}
                        onDelete={setContactToDelete}
                    />
                )}
            </main>

            <ContactProfileModal
                isOpen={Boolean(profileContact)}
                contact={profileContact}
                onClose={() => setProfileContact(null)}
                onEdit={(contact) => {
                    setProfileContact(null);
                    handleEdit(contact);
                }}
            />

            <ContactModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={selectedContact}
                onSubmit={handleSave}
            />

            <DeleteConfirmDialog
                isOpen={Boolean(contactToDelete)}
                contact={contactToDelete}
                onConfirm={handleDelete}
                onCancel={() => setContactToDelete(null)}
                loading={deleting}
            />
        </div>
    );
}

export default Contacts;
