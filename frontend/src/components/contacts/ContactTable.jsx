function ContactTable({ contacts, onView, onEdit, onDelete }) {
    if (contacts.length === 0) {
        return <p className="text-slate-500 text-sm">No contacts found.</p>;
    }

    const getDisplayName = (contact) =>
        [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim() ||
        contact.name;

    const getPrimaryPhone = (contact) =>
        contact.phones?.[0]?.phone || contact.phone || "-";

    return (
        <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="p-3 font-medium">Name</th>
                        <th className="p-3 font-medium">Phone</th>
                        <th className="p-3 font-medium text-right">Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {contacts.map((contact) => (
                        <tr
                            key={contact.id}
                            onClick={() => onView?.(contact)}
                            className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50 cursor-pointer"
                        >
                            <td className="p-3 font-medium text-slate-900">
                                {getDisplayName(contact)}
                            </td>
                            <td className="p-3 text-slate-600">
                                {getPrimaryPhone(contact)}
                            </td>

                            <td
                                className="p-3 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={() => onView?.(contact)}
                                    className="mr-3 text-indigo-600 hover:underline cursor-pointer"
                                >
                                    View
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onEdit(contact)}
                                    className="mr-3 text-blue-600 hover:underline cursor-pointer"
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onDelete(contact)}
                                    className="text-red-600 hover:underline cursor-pointer"
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default ContactTable;
