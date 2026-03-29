import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Pizza, User, LogOut, ShoppingCart, LayoutDashboard, Package } from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

const Header = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 glass-nav" data-testid="main-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group" data-testid="logo-link">
            <div className="w-10 h-10 bg-[#E63946] rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <Pizza className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-[#264653] font-['Outfit']">
              Pizza Builder <span className="text-[#E63946]">Pro</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {user && !isAdmin && (
              <>
                <Link
                  to="/dashboard"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/dashboard') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-dashboard"
                >
                  Menu
                </Link>
                <Link
                  to="/build"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/build') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-build"
                >
                  Build Pizza
                </Link>
                <Link
                  to="/orders"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/orders') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-orders"
                >
                  My Orders
                </Link>
              </>
            )}
            {user && isAdmin && (
              <>
                <Link
                  to="/admin"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/admin') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-admin-dashboard"
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin/inventory"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/admin/inventory') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-inventory"
                >
                  Inventory
                </Link>
                <Link
                  to="/admin/orders"
                  className={`text-sm font-medium transition-colors ${
                    isActive('/admin/orders') ? 'text-[#E63946]' : 'text-[#264653] hover:text-[#E63946]'
                  }`}
                  data-testid="nav-admin-orders"
                >
                  Orders
                </Link>
              </>
            )}
          </nav>

          {/* Auth Actions */}
          <div className="flex items-center gap-4">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 hover:bg-[#E63946]/10"
                    data-testid="user-menu-trigger"
                  >
                    <div className="w-8 h-8 bg-[#F4A261] rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="hidden sm:inline text-sm font-medium text-[#264653]">
                      {user.name || user.email}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-[#6D6875]">{user.email}</p>
                    {isAdmin && (
                      <span className="inline-block mt-1 text-xs bg-[#E63946]/10 text-[#E63946] px-2 py-0.5 rounded-full">
                        Admin
                      </span>
                    )}
                  </div>
                  <DropdownMenuSeparator />
                  {!isAdmin && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/dashboard')} data-testid="menu-dashboard">
                        <LayoutDashboard className="w-4 h-4 mr-2" />
                        Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/orders')} data-testid="menu-orders">
                        <Package className="w-4 h-4 mr-2" />
                        My Orders
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/build')} data-testid="menu-build">
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Build Pizza
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-[#E63946]" data-testid="menu-logout">
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login">
                  <Button variant="ghost" className="text-[#264653]" data-testid="login-button">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="register-button">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
