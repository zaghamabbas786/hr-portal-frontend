'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Building2, Users, Plus, Edit, Trash2, X } from 'lucide-react';

interface Department {
  id: string;
  name: string;
  description: string;
  tag: string;
  createdAt: string;
  _count?: {
    users: number;
    tickets: number;
  };
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  departmentId: string;
}

export default function DepartmentsPage() {
  const { user: currentUser } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedDepartmentDetail, setSelectedDepartmentDetail] = useState<Department | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    tag: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [departmentsResponse, usersResponse] = await Promise.all([
        api.get('/departments'),
        currentUser?.role === 'HR' || currentUser?.role === 'ADMIN' 
          ? api.get('/users?limit=1000') // Get all users for department stats
          : Promise.resolve({ data: { data: [] } }),
      ]);
      
      const departmentsData = departmentsResponse.data;
      const usersData = usersResponse.data.data || usersResponse.data; // Handle both paginated and non-paginated responses
      
      // Add user and ticket counts to departments
      const departmentsWithCounts = departmentsData.map((dept: Department) => ({
        ...dept,
        _count: {
          users: usersData.filter((user: User) => user.departmentId === dept.id).length,
          tickets: 0, // We'll implement this when we have ticket counts
        },
      }));
      
      setDepartments(departmentsWithCounts);
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDepartment = async (departmentId: string) => {
    if (!confirm('Are you sure you want to delete this department? This action cannot be undone.')) return;

    try {
      await api.delete(`/departments/${departmentId}`);
      setDepartments(departments.filter(dept => dept.id !== departmentId));
      toast.success('Department deleted successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete department');
    }
  };

  const getDepartmentUsers = (departmentId: string) => {
    return users.filter(user => user.departmentId === departmentId);
  };

  const getDepartmentUsersByRole = (departmentId: string) => {
    const departmentUsers = getDepartmentUsers(departmentId);
    return {
      admins: departmentUsers.filter(user => user.role === 'ADMIN').length,
      hr: departmentUsers.filter(user => user.role === 'HR').length,
      employees: departmentUsers.filter(user => user.role === 'EMPLOYEE').length,
      total: departmentUsers.length,
    };
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.post('/departments', formData);
      const newDepartment = { 
        ...response.data, 
        _count: { users: 0, tickets: 0 } 
      };
      setDepartments([...departments, newDepartment]);
      setFormData({ name: '', description: '', tag: '' });
      setShowCreateModal(false);
      toast.success('Department created successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create department');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', tag: '' });
    setShowCreateModal(false);
  };

  const viewDepartmentDetails = (department: Department) => {
    setSelectedDepartmentDetail(department);
    setShowDetailModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Department Management</h1>
          <p className="mt-2 text-gray-600">Manage departments and organizational structure</p>
        </div>
        {(currentUser?.role === 'HR' || currentUser?.role === 'ADMIN') && (
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Department
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100">
              <Building2 className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Departments</p>
              <p className="text-2xl font-bold text-gray-900">{departments.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-green-100">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-purple-100">
              <Building2 className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Users/Dept</p>
              <p className="text-2xl font-bold text-gray-900">
                {departments.length > 0 ? Math.round(users.length / departments.length) : 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departments.map((department) => (
          <div key={department.id} className="card">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center">
                  <div className="p-2 rounded-lg bg-primary-100">
                    <Building2 className="h-5 w-5 text-primary-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">{department.name}</h3>
                    <p className="text-sm text-gray-500">@{department.tag}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-gray-600">{department.description}</p>
                
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Users</p>
                    <p className="text-xl font-bold text-gray-900">{department._count?.users || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Tickets</p>
                    <p className="text-xl font-bold text-gray-900">{department._count?.tickets || 0}</p>
                  </div>
                </div>

                {/* Role Breakdown */}
                {department._count?.users && department._count.users > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-500 mb-2">Role Distribution</p>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {(() => {
                        const roleStats = getDepartmentUsersByRole(department.id);
                        return (
                          <>
                            <div className="text-center p-2 bg-red-50 rounded">
                              <div className="font-bold text-red-600">{roleStats.admins}</div>
                              <div className="text-red-500">Admin</div>
                            </div>
                            <div className="text-center p-2 bg-blue-50 rounded">
                              <div className="font-bold text-blue-600">{roleStats.hr}</div>
                              <div className="text-blue-500">HR</div>
                            </div>
                            <div className="text-center p-2 bg-green-50 rounded">
                              <div className="font-bold text-green-600">{roleStats.employees}</div>
                              <div className="text-green-500">Staff</div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* Department Users */}
                {department._count?.users && department._count.users > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-500 mb-2">Team Members</p>
                    <div className="space-y-1">
                      {getDepartmentUsers(department.id).slice(0, 3).map((user) => (
                        <div key={user.id} className="flex items-center text-sm">
                          <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-medium text-gray-600">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="ml-2 text-gray-600">{user.name}</span>
                          <span className="ml-1 text-xs text-gray-400">({user.role})</span>
                        </div>
                      ))}
                      {department._count.users > 3 && (
                        <p className="text-xs text-gray-400">+{department._count.users - 3} more</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-4 text-xs text-gray-400">
                  Created {new Date(department.createdAt).toLocaleDateString()}
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-1 ml-4">
                <button
                  onClick={() => viewDepartmentDetails(department)}
                  className="p-1 text-gray-400 hover:text-blue-600"
                  title="View Details"
                >
                  <Users className="h-4 w-4" />
                </button>
                {(currentUser?.role === 'HR' || currentUser?.role === 'ADMIN') && (
                  <>
                    <button
                      onClick={() => {
                        setSelectedDepartment(department);
                        setShowEditModal(true);
                      }}
                      className="p-1 text-gray-400 hover:text-primary-600"
                      title="Edit Department"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    {currentUser?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDeleteDepartment(department.id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        title="Delete Department"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {departments.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Departments Found</h2>
          <p className="text-gray-600 mb-6">Get started by creating your first department.</p>
          {(currentUser?.role === 'HR' || currentUser?.role === 'ADMIN') && (
            <button 
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
            >
              Create Department
            </button>
          )}
        </div>
      )}

      {/* Department Tags Reference */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Department Tags</h3>
          <p className="text-sm text-gray-500">Use these tags to mention departments in tickets</p>
        </div>
        <div className="px-6 py-4">
          <div className="flex flex-wrap gap-2">
            {departments.map((dept) => (
              <span
                key={dept.id}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800"
              >
                @{dept.tag}
              </span>
            ))}
          </div>
          {departments.length === 0 && (
            <p className="text-gray-500 text-sm">No department tags available</p>
          )}
        </div>
      </div>

      {/* Department Detail Modal */}
      {showDetailModal && selectedDepartmentDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedDepartmentDetail.name} Department Details
              </h3>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Department Info */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Department Information</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div><strong>Name:</strong> {selectedDepartmentDetail.name}</div>
                  <div><strong>Tag:</strong> @{selectedDepartmentDetail.tag}</div>
                  <div><strong>Description:</strong> {selectedDepartmentDetail.description}</div>
                  <div><strong>Created:</strong> {new Date(selectedDepartmentDetail.createdAt).toLocaleDateString()}</div>
                </div>
              </div>

              {/* Role Statistics */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">Role Distribution</h4>
                <div className="grid grid-cols-3 gap-4">
                  {(() => {
                    const roleStats = getDepartmentUsersByRole(selectedDepartmentDetail.id);
                    return (
                      <>
                        <div className="text-center p-4 bg-red-50 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">{roleStats.admins}</div>
                          <div className="text-sm text-red-500">Administrators</div>
                        </div>
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{roleStats.hr}</div>
                          <div className="text-sm text-blue-500">HR Staff</div>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{roleStats.employees}</div>
                          <div className="text-sm text-green-500">Employees</div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Team Members List */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">Team Members ({getDepartmentUsers(selectedDepartmentDetail.id).length})</h4>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {getDepartmentUsers(selectedDepartmentDetail.id).map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-sm font-medium text-primary-600">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        user.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                        user.role === 'HR' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {user.role}
                      </span>
                    </div>
                  ))}
                  {getDepartmentUsers(selectedDepartmentDetail.id).length === 0 && (
                    <p className="text-gray-500 text-center py-4">No team members in this department</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end p-6 border-t">
              <button
                onClick={() => setShowDetailModal(false)}
                className="btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Department Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 text-black">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-medium text-gray-900">Create New Department</h3>
              <button
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <form onSubmit={handleCreateDepartment} className="p-6 space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Department Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleFormChange}
                  className="input-field w-full"
                  placeholder="e.g., Information Technology"
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label htmlFor="tag" className="block text-sm font-medium text-gray-700 mb-2">
                  Department Tag *
                </label>
                <input
                  type="text"
                  id="tag"
                  name="tag"
                  required
                  value={formData.tag}
                  onChange={handleFormChange}
                  className="input-field w-full"
                  placeholder="e.g., IT"
                  maxLength={10}
                  disabled={isSubmitting}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Short tag for @ mentions (max 10 characters)
                </p>
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  id="description"
                  name="description"
                  required
                  value={formData.description}
                  onChange={handleFormChange}
                  rows={3}
                  className="input-field w-full resize-none"
                  placeholder="Brief description of the department's role and responsibilities"
                  disabled={isSubmitting}
                />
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
                      <Plus className="h-4 w-4 mr-2" />
                      Create Department
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
