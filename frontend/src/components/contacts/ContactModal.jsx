import ContactForm from "./ContactForm";

function ContactModal({
    isOpen,
    onClose,
    initialData,
    onSubmit,
}) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="mb-5 text-xl font-bold">
                    {initialData ? "Edit Contact" : "Add New Contact"}
                </h2>

                <ContactForm
                    key={initialData?.id ?? "new"}
                    initialData={initialData}
                    onSubmit={onSubmit}
                    onCancel={onClose}
                />
            </div>
        </div>
    );
}

export default ContactModal;
