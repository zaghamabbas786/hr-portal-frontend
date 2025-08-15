'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Pagination from '@/components/ui/Pagination';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import { User, Trash2, Edit, UserPlus, X, Search } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'HR' | 'EMPLOYEE';
  department: {
    id: string;
    name: string;
    tag: string;
  };
  createdAt: string;
}

interface Department {
  id: string;
  name: string;
  tag: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'EMPLOYEE' as 'ADMIN' | 'HR' | 'EMPLOYEE',
    departmentId: '',
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (currentUser?.role === 'HR' || currentUser?.role === 'ADMIN') {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [currentUser]);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1); // Reset to first page when filters change
      fetchData(1);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, roleFilter, departmentFilter]);

  const fetchData = async (page = currentPage) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '10');
      if (searchTerm) params.append('search', searchTerm);
      if (roleFilter) params.append('role', roleFilter);
      if (departmentFilter) params.append('departmentId', departmentFilter);
      
      const [usersResponse, departmentsResponse] = await Promise.all([
        api.get(`/users?${params.toString()}`),
        api.get('/departments'),
      ]);
      
      setUsers(usersResponse.data.data);
      setPagination(usersResponse.data.pagination);
      setDepartments(departmentsResponse.data);
      setCurrentPage(page);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    fetchData(page);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    setIsDeleting(true);
    try {
      await api.delete(`/users/${userToDelete.id}`);
      // Refresh the data to get updated pagination
      await fetchData(currentPage);
      setShowDeleteModal(false);
      setUserToDelete(null);
      toast.success('User deleted successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete user');
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteModal = (user: User) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800';
      case 'HR':
        return 'bg-blue-100 text-blue-800';
      case 'EMPLOYEE':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.post('/auth/register', formData);
      const newUser = response.data.user;
      setUsers([...users, newUser]);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'EMPLOYEE',
        departmentId: '',
      });
      setShowCreateModal(false);
      toast.success('User created successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'EMPLOYEE',
      departmentId: '',
    });
    setShowCreateModal(false);
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    
    setIsSubmitting(true);

    try {
      const updateData = {
        name: formData.name,
        role: formData.role,
        departmentId: formData.departmentId,
      };
      
      const response = await api.patch(`/users/${selectedUser.id}`, updateData);
      const updatedUser = response.data;
      
      setUsers(users.map(user => 
        user.id === selectedUser.id ? updatedUser : user
      ));
      
      setSelectedUser(null);
      setShowEditModal(false);
      toast.success('User updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      departmentId: user.department?.id,
    });
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setSelectedUser(null);
    setShowEditModal(false);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'EMPLOYEE',
      departmentId: '',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (currentUser?.role !== 'HR' && currentUser?.role !== 'ADMIN') {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-12">
          <User className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view user management.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="mt-2 text-gray-600">Manage system users and their roles</p>
        </div>
                 <button 
           onClick={() => setShowCreateModal(true)}
           className="btn-primary flex items-center"
         >
           <UserPlus className="h-5 w-5 mr-2" />
           Add User
         </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100">
              <User className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-red-100">
              <User className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Admins</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.role === 'ADMIN').length}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100">
              <User className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">HR Staff</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.role === 'HR').length}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-green-100">
              <User className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Employees</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.role === 'EMPLOYEE').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search users..."
              className="pl-10 input-field w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="input-field"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="HR">HR</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
          <select
            className="input-field"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">All Users</h3>
          <p className="text-sm text-gray-500">
            {pagination.total} users found
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{user.name}</div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleBadgeColor(user.role)}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user?.department?.name || 'N/A'}</div>
                    <div className="text-sm text-gray-500">@{user?.department?.tag || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                                           <button
                       onClick={() => openEditModal(user)}
                       className="text-primary-600 hover:text-primary-900"
                     >
                       <Edit className="h-4 w-4" />
                     </button>
                      {currentUser?.role === 'ADMIN' && user.id !== currentUser.id && (
                        <button
                          onClick={() => openDeleteModal(user)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.total > 0 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            hasNext={pagination.hasNext}
            hasPrev={pagination.hasPrev}
            onPageChange={handlePageChange}
            total={pagination.total}
            limit={pagination.limit}
          />
        )}
      </div>

       {/* Edit User Modal */}
       {showEditModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 text-black">
           <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
             <div className="flex items-center justify-between p-6 border-b">
               <h3 className="text-lg font-medium text-gray-900">Edit User</h3>
               <button
                 onClick={closeEditModal}
                 className="text-gray-400 hover:text-gray-600"
               >
                 <X className="h-6 w-6" />
               </button>
             </div>
             
             <form onSubmit={handleEditUser} className="p-6 space-y-4">
               <div>
                 <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-2">
                   Full Name *
                 </label>
                 <input
                   type="text"
                   id="edit-name"
                   name="name"
                   required
                   value={formData.name}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   placeholder="e.g., John Doe"
                   disabled={isSubmitting}
                 />
               </div>

               <div>
                 <label htmlFor="edit-email" className="block text-sm font-medium text-gray-700 mb-2">
                   Email Address
                 </label>
                 <input
                   type="email"
                   id="edit-email"
                   name="email"
                   value={formData.email}
                   className="input-field w-full bg-gray-100"
                   disabled={true}
                 />
                 <p className="mt-1 text-sm text-gray-500">
                   Email cannot be changed
                 </p>
               </div>

               <div>
                 <label htmlFor="edit-role" className="block text-sm font-medium text-gray-700 mb-2">
                   Role *
                 </label>
                 <select
                   id="edit-role"
                   name="role"
                   required
                   value={formData.role}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   disabled={isSubmitting}
                 >
                   <option value="EMPLOYEE">Employee</option>
                   <option value="HR">HR Staff</option>
                   {currentUser?.role === 'ADMIN' && (
                     <option value="ADMIN">Administrator</option>
                   )}
                 </select>
                 <p className="mt-1 text-sm text-gray-500">
                   {currentUser?.role === 'HR' 
                     ? 'HR can assign Employee or HR roles'
                     : 'Admin can assign any role'
                   }
                 </p>
               </div>

               <div>
                 <label htmlFor="edit-departmentId" className="block text-sm font-medium text-gray-700 mb-2">
                   Department *
                 </label>
                 <select
                   id="edit-departmentId"
                   name="departmentId"
                   required
                   value={formData.departmentId}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   disabled={isSubmitting}
                 >
                   <option value="">Select a department</option>
                   {departments.map((dept) => (
                     <option key={dept.id} value={dept.id}>
                       {dept.name} (@{dept.tag})
                     </option>
                   ))}
                 </select>
               </div>

               <div className="flex items-center justify-end space-x-3 pt-4 border-t">
                 <button
                   type="button"
                   onClick={closeEditModal}
                   className="btn-secondary"
                   disabled={isSubmitting}
                 >
                   Cancel
                 </button>
                 <button
                   type="submit"
                   className="btn-primary flex items-center"
                   disabled={isSubmitting}
                 >
                   {isSubmitting ? (
                     <>
                       <LoadingSpinner size="small" />
                       Updating...
                     </>
                   ) : (
                     <>
                       <Edit className="h-4 w-4 mr-2" />
                       Update User
                     </>
                   )}
                 </button>
               </div>
             </form>
           </div>
         </div>
       )}

       {/* Create User Modal */}
       {showCreateModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 text-black">
           <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
             <div className="flex items-center justify-between p-6 border-b">
               <h3 className="text-lg font-medium text-gray-900">Create New User</h3>
               <button
                 onClick={resetForm}
                 className="text-gray-400 hover:text-gray-600"
               >
                 <X className="h-6 w-6" />
               </button>
             </div>
             
             <form onSubmit={handleCreateUser} className="p-6 space-y-4">
               <div>
                 <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                   Full Name *
                 </label>
                 <input
                   type="text"
                   id="name"
                   name="name"
                   required
                   value={formData.name}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   placeholder="e.g., John Doe"
                   disabled={isSubmitting}
                 />
               </div>

               <div>
                 <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                   Email Address *
                 </label>
                 <input
                   type="email"
                   id="email"
                   name="email"
                   required
                   value={formData.email}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   placeholder="e.g., john@company.com"
                   disabled={isSubmitting}
                 />
               </div>

               <div>
                 <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                   Password *
                 </label>
                 <input
                   type="password"
                   id="password"
                   name="password"
                   required
                   value={formData.password}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   placeholder="Minimum 6 characters"
                   minLength={6}
                   disabled={isSubmitting}
                 />
               </div>

               <div>
                 <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                   Role *
                 </label>
                 <select
                   id="role"
                   name="role"
                   required
                   value={formData.role}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   disabled={isSubmitting}
                 >
                   <option value="EMPLOYEE">Employee</option>
                   <option value="HR">HR Staff</option>
                   {currentUser?.role === 'ADMIN' && (
                     <option value="ADMIN">Administrator</option>
                   )}
                 </select>
                 <p className="mt-1 text-sm text-gray-500">
                   {currentUser?.role === 'HR' 
                     ? 'HR can assign Employee or HR roles'
                     : 'Admin can assign any role'
                   }
                 </p>
               </div>

               <div>
                 <label htmlFor="departmentId" className="block text-sm font-medium text-gray-700 mb-2">
                   Department *
                 </label>
                 <select
                   id="departmentId"
                   name="departmentId"
                   required
                   value={formData.departmentId}
                   onChange={handleFormChange}
                   className="input-field w-full"
                   disabled={isSubmitting}
                 >
                   <option value="">Select a department</option>
                   {departments.map((dept) => (
                     <option key={dept.id} value={dept.id}>
                       {dept.name} (@{dept.tag})
                     </option>
                   ))}
                 </select>
               </div>

               <div className="flex items-center justify-end space-x-3 pt-4 border-t">
                 <button
                   type="button"
                   onClick={resetForm}
                   className="btn-secondary"
                   disabled={isSubmitting}
                 >
                   Cancel
                 </button>
                 <button
                   type="submit"
                   className="btn-primary flex items-center"
                   disabled={isSubmitting}
                 >
                   {isSubmitting ? (
                     <>
                       <LoadingSpinner size="small" />
                       Creating...
                     </>
                   ) : (
                     <>
                       <UserPlus className="h-4 w-4 mr-2" />
                       Create User
                     </>
                   )}
                 </button>
               </div>
             </form>
           </div>
         </div>
                )}

      {/* Delete User Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteUser}
        title="Delete User"
        message={`Are you sure you want to delete user "${userToDelete?.name}"? This action cannot be undone and will remove all associated data.`}
        confirmText="Delete User"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />
     </div>
   );
 }
