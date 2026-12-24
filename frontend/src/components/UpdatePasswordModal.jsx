import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import AuthServices from '../Services/AuthService';
import useAuthStore from '../store/useAuthStore';
import { clearAuthSession, getToken } from '../Utils/auth';
import { getErrorMessage } from '../Utils/ErrorMessage';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const REQUEST_TIMEOUT_MS = 15000;

const UpdatePasswordModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const clearUser = useAuthStore((state) => state.clearUser);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modalRef = useRef(null);
  const initialFocusRef = useRef(null);
  const previousFocusRef = useRef(null);
  const openedTokenRef = useRef(null);
  const abortControllerRef = useRef(null);
  const abortReasonRef = useRef(null);

  const resetAndClose = useCallback(() => {
    if (abortControllerRef.current) {
      abortReasonRef.current = 'user';
      abortControllerRef.current.abort();
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      openedTokenRef.current = null;
      return;
    }

    openedTokenRef.current = getToken();
    previousFocusRef.current = document.activeElement;
    initialFocusRef.current?.focus();

    const handleStorage = (event) => {
      if ((event.key === null || event.key === 'token') && getToken() !== openedTokenRef.current) {
        toast.error('Session changed. Please reopen the dialog to update your password.');
        resetAndClose();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (abortControllerRef.current) {
        abortReasonRef.current = 'user';
        abortControllerRef.current.abort();
      }
      const previousElement = previousFocusRef.current;
      if (previousElement && typeof previousElement.focus === 'function') {
        previousElement.focus();
      }
    };
  }, [isOpen, resetAndClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        resetAndClose();
        return;
      }

      if (event.key !== 'Tab' || !modalRef.current) {
        return;
      }

      const focusable = Array.from(modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!modalRef.current.contains(active) || !focusable.includes(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, resetAndClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const activeToken = getToken();
    if (!activeToken || activeToken !== openedTokenRef.current) {
      toast.error('Session changed. Please reopen the dialog to update your password.');
      resetAndClose();
      return;
    }

    if (!currentPassword || !newPassword.trim()) {
      toast.error('Current password and new password are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      toast.error('Password must not exceed 72 UTF-8 bytes');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    abortReasonRef.current = null;
    const timeoutId = setTimeout(() => {
      abortReasonRef.current = 'timeout';
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    setIsSubmitting(true);
    try {
      const response = await AuthServices.updatePassword(
        {
          currentPassword,
          password: newPassword,
        },
        {
          signal: controller.signal,
          timeout: REQUEST_TIMEOUT_MS,
          headers: {
            Authorization: `Bearer ${activeToken}`,
          },
        }
      );
      let cleared = false;
      try {
        clearUser();
        cleared = clearAuthSession();
      } catch {
        cleared = clearAuthSession();
      }
      resetAndClose();
      if (cleared) {
        toast.success(
          `${response.data?.message || 'Password updated successfully'}. Please log in again.`
        );
      } else {
        toast.error(
          'Password updated, but local session data could not be cleared. Please log in again.'
        );
      }
      navigate('/login', { replace: true });
    } catch (error) {
      if (error.code === 'ERR_CANCELED' || error.name === 'CanceledError') {
        if (abortReasonRef.current === 'timeout') {
          toast.error('Request timed out. Please try again.');
        }
        return;
      }
      toast.error(getErrorMessage(error));
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-password-title"
      onClick={resetAndClose}
    >
      <div
        ref={modalRef}
        className="w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="update-password-title" className="text-lg font-bold text-slate-900">
            Update Password
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-medium cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="current-password" className="block text-xs font-medium text-slate-600 mb-1">
              Current Password
            </label>
            <input
              id="current-password"
              ref={initialFocusRef}
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800"
              required
            />
          </div>

          <div>
            <label htmlFor="new-password" className="block text-xs font-medium text-slate-600 mb-1">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800"
              required
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-xs font-medium text-slate-600 mb-1">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Updating...' : 'Save Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdatePasswordModal;
