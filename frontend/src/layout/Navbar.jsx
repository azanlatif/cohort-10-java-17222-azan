import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import useAuthStore from '../store/useAuthStore';
import { clearAuthSession } from '../Utils/auth';

const navLinkClass = ({ isActive }) =>
  isActive
    ? 'text-indigo-600 font-semibold'
    : 'text-slate-600 hover:text-slate-900 transition';

const Navbar = ({ handleLogout }) => {
  const navigate = useNavigate();
  const clearUser = useAuthStore((state) => state.clearUser);

  const onLogout = () => {
    if (handleLogout) {
      handleLogout();
      return;
    }

    let cleared = false;
    try {
      clearUser();
      cleared = clearAuthSession();
    } catch {
      cleared = clearAuthSession();
    }
    navigate('/login');
    if (cleared) {
      toast.success('Logout Successfully');
    } else {
      toast.error('Signed out, but local session data could not be cleared.');
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
      <span className="text-xl font-bold text-indigo-600">CMS-10Pearls</span>
      <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
        <NavLink to="/home" className={navLinkClass}>
          Dashboard
        </NavLink>
        <NavLink to="/contacts" className={navLinkClass}>
          Contacts
        </NavLink>
        <NavLink to="/profile" className={navLinkClass}>
          Profile
        </NavLink>
        <button
          type="button"
          className="px-4 py-2 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition cursor-pointer"
          onClick={onLogout}
        >
          Logout
        </button>
      </nav>
    </header>
  );
};

export default Navbar;
