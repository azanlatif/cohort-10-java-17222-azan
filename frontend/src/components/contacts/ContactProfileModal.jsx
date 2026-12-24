function ContactProfileModal({ isOpen, contact, onClose, onEdit }) {
    if (!isOpen || !contact) return null;

    const fullName =
        [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim() ||
        contact.name ||
        "Contact";

    const firstName = contact.firstName || (contact.name ? contact.name.split(" ")[0] : "-");
    const lastName =
        contact.lastName ||
        (contact.name && contact.name.includes(" ")
            ? contact.name.split(" ").slice(1).join(" ")
            : "-");

    const emails =
        contact.emails && contact.emails.length > 0
            ? contact.emails
            : contact.email
              ? [{ label: "Personal", email: contact.email }]
              : [];

    const phones =
        contact.phones && contact.phones.length > 0
            ? contact.phones
            : contact.phone
              ? [{ label: "Personal", phone: contact.phone }]
              : [];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">{fullName}</h2>
                        {contact.title && (
                            <p className="text-sm text-indigo-600 font-medium mt-0.5">
                                {contact.title}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
                        aria-label="Close"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-4 text-sm">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">First Name</p>
                            <p className="text-slate-900 mt-0.5">{firstName}</p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Last Name</p>
                            <p className="text-slate-900 mt-0.5">{lastName}</p>
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase">Title</p>
                        <p className="text-slate-900 mt-0.5">{contact.title || "-"}</p>
                    </div>

                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">
                            Email Addresses
                        </p>
                        {emails.length === 0 ? (
                            <p className="text-slate-500">-</p>
                        ) : (
                            <div className="space-y-1.5">
                                {emails.map((item, idx) => (
                                    <div
                                        key={`${item.label}-${item.email}-${idx}`}
                                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                                    >
                                        <span className="text-slate-900 break-all">{item.email}</span>
                                        <span className="shrink-0 rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600">
                                            {item.label || "Personal"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">
                            Phone Numbers
                        </p>
                        {phones.length === 0 ? (
                            <p className="text-slate-500">-</p>
                        ) : (
                            <div className="space-y-1.5">
                                {phones.map((item, idx) => (
                                    <div
                                        key={`${item.label}-${item.phone}-${idx}`}
                                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                                    >
                                        <span className="text-slate-900">{item.phone}</span>
                                        <span className="shrink-0 rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                                            {item.label || "Personal"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <p className="text-xs font-medium text-slate-500 uppercase">Address</p>
                        <p className="text-slate-900 mt-0.5">{contact.address || "-"}</p>
                    </div>
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 mt-6">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(contact)}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 cursor-pointer"
                        >
                            Edit Contact
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ContactProfileModal;
