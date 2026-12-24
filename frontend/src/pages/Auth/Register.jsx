import React, { useState } from 'react'
import AuthServices from '../../Services/AuthService';
import { toast } from 'sonner';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../Utils/ErrorMessage';

const Register = () => {

    const [name, setName] = useState("");
    const [method, setMethod] = useState("email");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) {
            return;
        }
        setIsSubmitting(true);
        try {
            const data =
                method === "email"
                    ? { name, email, password }
                    : { name, phone, password };
            const response = await AuthServices.registerUser(data);
            toast.success(response.data.message);
            navigate("/login");
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-xs bg-white border border-gray-300 rounded-md shadow-md p-6">
                <div className="flex justify-center mb-5">
                    <div className="w-20 h-20 bg-[#181818] rounded-full flex items-center justify-center">
                        <svg
                            xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10 text-white" aria-hidden="true"
                        >
                            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 mb-3 bg-gray-100 rounded text-xs font-medium">
                    <button
                        type="button"
                        onClick={() => setMethod("email")}
                        className={`py-1.5 rounded cursor-pointer transition ${
                            method === "email"
                                ? "bg-white text-gray-900 shadow-sm"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        Email
                    </button>
                    <button
                        type="button"
                        onClick={() => setMethod("phone")}
                        className={`py-1.5 rounded cursor-pointer transition ${
                            method === "phone"
                                ? "bg-white text-gray-900 shadow-sm"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        Phone
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <input
                            type="text"
                            placeholder="Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-500 text-gray-700"
                            required
                        />
                    </div>

                    {method === "email" ? (
                        <div>
                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-500 text-gray-700"
                                required
                            />
                        </div>
                    ) : (
                        <div>
                            <input
                                type="tel"
                                placeholder="Phone Number"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                maxLength={20}
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-500 text-gray-700"
                                required
                            />
                        </div>
                    )}

                    <div>
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-500 text-gray-700"
                            required
                        />
                    </div>

                    <div className="text-center pt-1 text-xs text-gray-700">
                        Already Registered! Please{' '}
                        <Link to="/login" className="text-blue-600 underline hover:text-blue-800">
                            Login
                        </Link>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-[#181818] text-white text-sm font-medium py-2 rounded hover:bg-black transition duration-200 tracking-wide cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'REGISTERING...' : 'REGISTER'}
                    </button>
                </form>

            </div>
        </div>
    )
}

export default Register
