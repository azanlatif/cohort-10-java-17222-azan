import { useState } from "react";

const EMAIL_LABELS = ["Work", "Personal", "Other"];
const PHONE_LABELS = ["Work", "Home", "Personal", "Other"];

const getInitialEmails = (initialData) => {
    if (initialData?.emails && initialData.emails.length > 0) {
        return initialData.emails.map((item) => ({
            label: item.label || "Personal",
            email: item.email || "",
        }));
    }
    if (initialData?.email) {
        return [{ label: "Personal", email: initialData.email }];
    }
    return [{ label: "Work", email: "" }];
};

const getInitialPhones = (initialData) => {
    if (initialData?.phones && initialData.phones.length > 0) {
        return initialData.phones.map((item) => ({
            label: item.label || "Personal",
            phone: item.phone || "",
        }));
    }
    if (initialData?.phone) {
        return [{ label: "Personal", phone: initialData.phone }];
    }
    return [{ label: "Personal", phone: "" }];
};

const getInitialFirstName = (initialData) => {
    if (initialData?.firstName) return initialData.firstName;
    if (initialData?.name) return initialData.name.split(" ")[0] || "";
    return "";
};

const getInitialLastName = (initialData) => {
    if (initialData?.lastName) return initialData.lastName;
    if (initialData?.name && initialData.name.includes(" ")) {
        return initialData.name.split(" ").slice(1).join(" ");
    }
    return "";
};

function ContactForm({ initialData, onSubmit, onCancel }) {
    const [firstName, setFirstName] = useState(() => getInitialFirstName(initialData));
    const [lastName, setLastName] = useState(() => getInitialLastName(initialData));
    const [title, setTitle] = useState(() => initialData?.title || "");
    const [emails, setEmails] = useState(() => getInitialEmails(initialData));
    const [phones, setPhones] = useState(() => getInitialPhones(initialData));
    const [address, setAddress] = useState(() => initialData?.address || "");

    const handleEmailChange = (index, field, value) => {
        setEmails((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
        );
    };

    const handlePhoneChange = (index, field, value) => {
        setPhones((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
        );
    };

    const addEmail = () => {
        setEmails((prev) => [...prev, { label: "Personal", email: "" }]);
    };

    const removeEmail = (index) => {
        setEmails((prev) => prev.filter((_, i) => i !== index));
    };

    const addPhone = () => {
        setPhones((prev) => [...prev, { label: "Work", phone: "" }]);
    };

    const removePhone = (index) => {
        setPhones((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const cleanEmails = emails
            .map((item) => ({ label: item.label, email: item.email.trim() }))
            .filter((item) => item.email !== "");

        const cleanPhones = phones
            .map((item) => ({ label: item.label, phone: item.phone.trim() }))
            .filter((item) => item.phone !== "");

        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

        onSubmit({
            name: fullName,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            title: title.trim(),
            email: cleanEmails[0]?.email || "",
            phone: cleanPhones[0]?.phone || "",
            emails: cleanEmails,
            phones: cleanPhones,
            address: address.trim(),
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                    name="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First Name"
                    maxLength={50}
                    required
                    className="w-full rounded border border-slate-300 p-2.5 text-sm"
                />
                <input
                    name="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last Name"
                    maxLength={50}
                    className="w-full rounded border border-slate-300 p-2.5 text-sm"
                />
            </div>

            <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (e.g. Software Engineer)"
                maxLength={100}
                className="w-full rounded border border-slate-300 p-2.5 text-sm"
            />

            {/* Email Addresses */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600">Email Addresses</span>
                    <button
                        type="button"
                        onClick={addEmail}
                        className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                        + Add Email
                    </button>
                </div>
                {emails.map((item, index) => (
                    <div key={index} className="flex gap-2">
                        <select
                            value={item.label}
                            onChange={(e) => handleEmailChange(index, "label", e.target.value)}
                            className="rounded border border-slate-300 px-2 py-2 text-sm bg-white"
                        >
                            {EMAIL_LABELS.map((label) => (
                                <option key={label} value={label}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="email"
                            value={item.email}
                            onChange={(e) => handleEmailChange(index, "email", e.target.value)}
                            placeholder="Email Address"
                            maxLength={100}
                            className="flex-1 rounded border border-slate-300 p-2 text-sm"
                        />
                        {emails.length > 1 && (
                            <button
                                type="button"
                                onClick={() => removeEmail(index)}
                                className="px-2 text-sm text-red-600 hover:text-red-800 cursor-pointer"
                                aria-label="Remove email"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {/* Phone Numbers */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600">Phone Numbers</span>
                    <button
                        type="button"
                        onClick={addPhone}
                        className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                        + Add Phone
                    </button>
                </div>
                {phones.map((item, index) => (
                    <div key={index} className="flex gap-2">
                        <select
                            value={item.label}
                            onChange={(e) => handlePhoneChange(index, "label", e.target.value)}
                            className="rounded border border-slate-300 px-2 py-2 text-sm bg-white"
                        >
                            {PHONE_LABELS.map((label) => (
                                <option key={label} value={label}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="tel"
                            value={item.phone}
                            onChange={(e) => handlePhoneChange(index, "phone", e.target.value)}
                            placeholder="Phone Number"
                            maxLength={20}
                            required={index === 0}
                            className="flex-1 rounded border border-slate-300 p-2 text-sm"
                        />
                        {phones.length > 1 && (
                            <button
                                type="button"
                                onClick={() => removePhone(index)}
                                className="px-2 text-sm text-red-600 hover:text-red-800 cursor-pointer"
                                aria-label="Remove phone"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                ))}
            </div>

            <textarea
                name="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address"
                maxLength={255}
                rows={2}
                className="w-full rounded border border-slate-300 p-2.5 text-sm"
            />

            <div className="flex gap-3 pt-1">
                <button
                    type="submit"
                    className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 cursor-pointer"
                >
                    Save Contact
                </button>

                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

export default ContactForm;
