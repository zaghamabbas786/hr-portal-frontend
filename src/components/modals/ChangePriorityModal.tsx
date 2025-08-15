import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { api } from '@/lib/api';

interface Ticket {
  id: string;
  title: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

interface ChangePriorityModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: Ticket;
  onTicketUpdated: (updatedTicket: any) => void;
}

export default function ChangePriorityModal({
  isOpen,
  onClose,
  ticket,
  onTicketUpdated,
}: ChangePriorityModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>(ticket.priority);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPriority === ticket.priority) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.patch(`/tickets/${ticket.id}`, {
        priority: selectedPriority,
      });
      onTicketUpdated(response.data);
      onClose();
      toast.success('Ticket priority updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update priority');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'LOW':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-orange-600" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">Change Priority</h3>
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
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Ticket</h4>
            <p className="text-sm text-gray-600">{ticket.title}</p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select New Priority
            </label>
            <div className="space-y-2">
              {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const).map((priority) => (
                <label key={priority} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="priority"
                    value={priority}
                    checked={selectedPriority === priority}
                    onChange={(e) => setSelectedPriority(e.target.value as typeof priority)}
                    className="mr-3"
                    disabled={isSubmitting}
                  />
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(priority)}`}>
                    {priority}
                  </span>
                  {priority === ticket.priority && (
                    <span className="ml-2 text-xs text-gray-500">(current)</span>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3">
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
              disabled={isSubmitting || selectedPriority === ticket.priority}
              className={`btn-primary flex items-center ${isSubmitting || selectedPriority === ticket.priority ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="small" />
                  <span className="ml-2">Updating...</span>
                </>
              ) : (
                'Update Priority'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
