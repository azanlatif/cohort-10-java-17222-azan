import React, { useState } from 'react'
import AuthServices from '../../Services/AuthService';
import { toast } from 'sonner';
import { Link, useNavigate } from "react-router-dom"
import { getErrorMessage } from '../../Utils/ErrorMessage';
import { setAuthSession } from '../../Utils/auth';
import useAuthStore from '../../store/useAuthStore';

const Login = () => {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const setUser = useAuthStore((state) => state.setUser);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) {
            return;
        }
        setIsSubmitting(true);
        try {
            const trimmedIdentifier = email.trim();
            const data = trimmedIdentifier.includes("@")
                ? { email: trimmedIdentifier, password }
                : { phone: trimmedIdentifier, password };
            const response = await AuthServices.loginUser(data)
            const token = response.data?.token;
            const userName = response.data?.user?.name || response.data?.name;
            if (!token) {
                toast.error('Authentication token missing from server response');
                return;
            }
            if (!setAuthSession({ token, userName })) {
                toast.error('Unable to save login session in browser storage');
                return;
            }
            try {
                setUser(response.data?.user || null, token);
            } catch {
                // Profile cache failure must not block a valid login
            }
            toast.success(`Welcome back, ${userName || 'User'}!`);
            navigate('/home')
        } catch (error) {
           toast.error(getErrorMessage(error))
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

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <input
                            type="text"
                            placeholder="Email or Phone Number"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-500 text-gray-700"
                            required
                        />
                    </div>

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
                        not a user? please{' '}
                        <Link to="/register" className="text-blue-600 underline hover:text-blue-800">
                            Register
                        </Link>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-[#181818] text-white text-sm font-medium py-2 rounded hover:bg-black transition duration-200 tracking-wide cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? 'LOGGING IN...' : 'LOGIN'}
                    </button>
                </form>

            </div>
        </div>
    )
}

export default Login


