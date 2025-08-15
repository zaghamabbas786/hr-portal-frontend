'use client';

import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Ticket, 
  Users, 
  Building, 
  Plus, 
  Settings,
  X 
} from 'lucide-react';
// Utility function to combine class names
function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth();
  const pathname = usePathname();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket },
    { name: 'Create Ticket', href: '/dashboard/tickets/create', icon: Plus },
  ];

  // Add HR/Admin specific navigation items
  if (user?.role === 'HR' || user?.role === 'ADMIN') {
    navigation.push(
      { name: 'Users', href: '/dashboard/users', icon: Users },
      { name: 'Departments', href: '/dashboard/departments', icon: Building }
    );
  }

  if (user?.role === 'ADMIN') {
    navigation.push(
      { name: 'Settings', href: '/dashboard/settings', icon: Settings }
    );
  }
  console.log(user);
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={clsx(
        'fixed top-0 left-0 z-30 h-full w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between h-16 px-4 border-b lg:hidden">
          <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav className="mt-16 lg:mt-0 px-4 py-6">
          <div className="space-y-2">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => onClose()}
                  className={clsx(
                    'flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                    isActive
                      ? 'bg-primary-100 text-primary-700 border-r-2 border-primary-500'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </div>

          {user?.department && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="px-4 py-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Department
                </h3>
                <div className="mt-2 flex items-center">
                  <Building className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-700">{user.department.name}</span>
                  <span className="ml-2 px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded">
                    @{user.department.tag}
                  </span>
                </div>
              </div>
            </div>
          )}
        </nav>
      </div>
    </>
  );
}
