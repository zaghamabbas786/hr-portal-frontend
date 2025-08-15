import { useState, useEffect } from 'react';
import { X, UserCog } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api } from '@/lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: {
    id: string;
    name: string;
    tag: string;
  };
}

interface Ticket {
  id: string;
  title: string;
  assignedTo?: {
    id: string;
    name: string;
    email: string;
  };
}

interface AssignTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: Ticket;
  onTicketUpdated: (updatedTicket: any) => void;
}

export default function AssignTicketModal({
  isOpen,
  onClose,
  ticket,
  onTicketUpdated,
}: AssignTicketModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      setSelectedUserId(ticket.assignedTo?.id || '');
    }
  }, [isOpen, ticket.assignedTo]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/users?limit=1000'); // Get all users for assignment
      const usersData = response.data.data || response.data;
      setUsers(usersData);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      toast.error('Please select a user to assign the ticket to');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.patch(`/tickets/${ticket.id}/assign`, {
        assignedToId: selectedUserId,
      });
      onTicketUpdated(response.data);
      onClose();
      toast.success('Ticket assigned successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to assign ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  const selectedUser = users.find(user => user.id === selectedUserId);

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <UserCog className="h-5 w-5 text-blue-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">Assign Ticket</h3>
          </div>
          {!isSubmitting && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Ticket</h4>
            <p className="text-sm text-gray-600">{ticket.title}</p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="large" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="assignedTo" className="block text-sm font-medium text-gray-700 mb-2">
                  Assign to User *
                </label>
                <select
                  id="assignedTo"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="input-field w-full"
                  disabled={isSubmitting}
                  required
                >
                  <option value="">Select a user...</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email}) - {user.role}
                      {user.department && ` - ${user.department.name}`}
                    </option>
                  ))}
                </select>
              </div>

              {selectedUser && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-900 mb-1">Selected User</h5>
                  <p className="text-sm text-gray-600">{selectedUser.name}</p>
                  <p className="text-xs text-gray-500">{selectedUser.email}</p>
                  <p className="text-xs text-gray-500">
                    {selectedUser.role}
                    {selectedUser.department && ` • ${selectedUser.department.name}`}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className={`btn-secondary ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedUserId}
                  className={`btn-primary flex items-center ${isSubmitting || !selectedUserId ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-2">Assigning...</span>
                    </>
                  ) : (
                    'Assign Ticket'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
