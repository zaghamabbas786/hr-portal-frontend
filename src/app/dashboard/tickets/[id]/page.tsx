'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import EditTicketModal from '@/components/modals/EditTicketModal';
import AssignTicketModal from '@/components/modals/AssignTicketModal';
import ChangePriorityModal from '@/components/modals/ChangePriorityModal';
import ChangeStatusModal from '@/components/modals/ChangeStatusModal';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  Building2, 
  MessageSquare, 
  Edit,
  Trash2,
  UserCheck,
  Clock,
  AlertCircle,
  CheckCircle,
  UserCog
} from 'lucide-react';

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  assignedTo?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  department?: {
    id: string;
    name: string;
    tag: string;
  };
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchTicket();
      fetchComments();
    }
  }, [params.id]);

  const fetchTicket = async () => {
    try {
      const response = await api.get(`/tickets/${params.id}`);
      setTicket(response.data);
    } catch (error: any) {
      toast.error('Failed to fetch ticket details');
      console.error('Error fetching ticket:', error);
      if (error.response?.status === 404) {
        router.push('/dashboard/tickets');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const response = await api.get(`/comments/ticket/${params.id}`);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      const response = await api.post('/comments', {
        content: newComment,
        ticketId: params.id,
      });
      setComments([...comments, response.data]);
      setNewComment('');
      toast.success('Comment added successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleResolveTicket = async () => {
    setIsResolving(true);
    try {
      const response = await api.patch(`/tickets/${params.id}/resolve`);
      setTicket(response.data);
      setShowResolveModal(false);
      toast.success('Ticket resolved successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to resolve ticket');
    } finally {
      setIsResolving(false);
    }
  };

  const handleDeleteTicket = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/tickets/${params.id}`);
      setShowDeleteModal(false);
      toast.success('Ticket deleted successfully');
      router.push('/dashboard/tickets');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete ticket');
    } finally {
      setIsDeleting(false);
    }
  };

  // Check if current user can resolve this ticket
  const canResolveTicket = () => {
    if (!ticket || !user) return false;
    
    // Already resolved or closed
    if (ticket.status === 'RESOLVED' || ticket.status === 'CLOSED') return false;
    
    // Only ticket creator or HR can resolve tickets
    return (
      user.role === 'HR' ||
      ticket.createdBy.id === user.id
    );
  };

  // Check if current user can change ticket status
  const canChangeStatus = () => {
    if (!ticket || !user) return false;
    
    // HR/Admin can change any ticket status
    if (user.role === 'HR' || user.role === 'ADMIN') return true;
    
    // Ticket creator can change their own ticket status
    if (ticket.createdBy.id === user.id) return true;
    
    // Assigned user can change the ticket status
    if (ticket.assignedTo?.id === user.id) return true;
    
    // Department members can change status of tickets assigned to their department
    if (user.departmentId && ticket.department?.id === user.departmentId) return true;
    
    return false;
  };

  const handleTicketUpdated = (updatedTicket: any) => {
    setTicket(updatedTicket);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'CLOSED':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Ticket Not Found</h2>
        <p className="text-gray-600 mb-6">The ticket you're looking for doesn't exist or you don't have permission to view it.</p>
        <Link href="/dashboard/tickets" className="btn-primary">
          Back to Tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link
          href="/dashboard/tickets"
          className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">{ticket.title}</h1>
          <div className="flex items-center space-x-3 mt-2">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(ticket.priority)}`}>
              {ticket.priority}
            </span>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(ticket.status)}`}>
              {ticket.status.replace('_', ' ')}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {canResolveTicket() && (
            <button 
              onClick={() => setShowResolveModal(true)}
              disabled={isResolving}
              className="btn-success flex items-center"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Resolve
            </button>
          )}
          {(user?.role === 'HR' || user?.role === 'ADMIN' || ticket.createdBy.id === user?.id) && (
            <button 
              onClick={() => setShowEditModal(true)}
              className="btn-secondary flex items-center"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </button>
          )}
          {(user?.role === 'ADMIN' || ticket.createdBy.id === user?.id) && (
            <button 
              onClick={() => setShowDeleteModal(true)}
              disabled={isDeleting}
              className="btn-danger flex items-center"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket Details */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Description</h3>
            </div>
            <div className="px-6 py-4">
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <MessageSquare className="h-5 w-5 mr-2" />
                Comments ({comments.length})
              </h3>
            </div>
            <div className="px-6 py-4">
              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="mb-6">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-sm font-medium text-primary-600">
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Add a comment..."
                      rows={3}
                      className="input-field w-full resize-none"
                      disabled={isSubmittingComment}
                    />
                    <div className="flex items-center justify-end mt-2">
                      <button
                        type="submit"
                        disabled={isSubmittingComment || !newComment.trim()}
                        className="btn-primary flex items-center"
                      >
                        {isSubmittingComment ? (
                          <>
                            <LoadingSpinner size="small" />
                            Adding...
                          </>
                        ) : (
                          'Add Comment'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Comments List */}
              <div className="space-y-4">
                {comments.length > 0 ? (
                  comments.map((comment) => (
                    <div key={comment.id} className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-sm font-medium text-primary-600">
                        {comment.author.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-medium text-gray-900">{comment.author.name}</span>
                          <span className="text-sm text-gray-500">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-700">{comment.content}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No comments yet. Be the first to comment!</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket Info */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Ticket Information</h3>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="flex items-center space-x-3">
                <User className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Created by</p>
                  <p className="text-sm text-gray-900">{ticket.createdBy.name}</p>
                  <p className="text-xs text-gray-500">{ticket.createdBy.email}</p>
                </div>
              </div>

              {ticket.assignedTo && (
                <div className="flex items-center space-x-3">
                  <UserCheck className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Assigned to</p>
                    <p className="text-sm text-gray-900">{ticket.assignedTo.name}</p>
                    <p className="text-xs text-gray-500">{ticket.assignedTo.email}</p>
                  </div>
                </div>
              )}

              {ticket.department && (
                <div className="flex items-center space-x-3">
                  <Building2 className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-500">Department</p>
                    <p className="text-sm text-gray-900">{ticket.department.name}</p>
                    <p className="text-xs text-gray-500">@{ticket.department.tag}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-3">
                <Calendar className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Created</p>
                  <p className="text-sm text-gray-900">
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(ticket.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Clock className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Last updated</p>
                  <p className="text-sm text-gray-900">
                    {new Date(ticket.updatedAt).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(ticket.updatedAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Actions</h3>
            </div>
            <div className="px-6 py-4 space-y-3">
              {canResolveTicket() && (
                <button 
                  onClick={() => setShowResolveModal(true)}
                  disabled={isResolving}
                  className="w-full btn-success flex items-center justify-center"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Resolve Ticket
                </button>
              )}
              
              {(user?.role === 'HR' || user?.role === 'ADMIN') && (
                <>
                  <button 
                    onClick={() => setShowAssignModal(true)}
                    className="w-full btn-primary flex items-center justify-center"
                  >
                    <UserCog className="h-4 w-4 mr-2" />
                    Assign Ticket
                  </button>
                  <button 
                    onClick={() => setShowPriorityModal(true)}
                    className="w-full btn-secondary flex items-center justify-center"
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Change Priority
                  </button>
                </>
              )}
              
              {canChangeStatus() && (
                <button 
                  onClick={() => setShowStatusModal(true)}
                  className="w-full btn-secondary flex items-center justify-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Change Status
                </button>
              )}
              
              {(ticket.createdBy.id === user?.id || user?.role === 'HR' || user?.role === 'ADMIN') && (
                <button 
                  onClick={() => setShowEditModal(true)}
                  className="w-full btn-secondary flex items-center justify-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Ticket
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resolve Confirmation Modal */}
      <ConfirmationModal
        isOpen={showResolveModal}
        onClose={() => setShowResolveModal(false)}
        onConfirm={handleResolveTicket}
        title="Resolve Ticket"
        message={`Are you sure you want to resolve this ticket "${ticket?.title}"? This action will mark the ticket as resolved and indicate that the issue has been addressed.`}
        confirmText="Resolve Ticket"
        cancelText="Cancel"
        type="success"
        isLoading={isResolving}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteTicket}
        title="Delete Ticket"
        message={`Are you sure you want to delete this ticket "${ticket?.title}"? This action cannot be undone and all associated comments will be permanently removed.`}
        confirmText="Delete Ticket"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeleting}
      />

      {/* Edit Ticket Modal */}
      {ticket && (
        <EditTicketModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          ticket={ticket}
          onTicketUpdated={handleTicketUpdated}
        />
      )}

      {/* Assign Ticket Modal */}
      {ticket && (
        <AssignTicketModal
          isOpen={showAssignModal}
          onClose={() => setShowAssignModal(false)}
          ticket={ticket}
          onTicketUpdated={handleTicketUpdated}
        />
      )}

      {/* Change Priority Modal */}
      {ticket && (
        <ChangePriorityModal
          isOpen={showPriorityModal}
          onClose={() => setShowPriorityModal(false)}
          ticket={ticket}
          onTicketUpdated={handleTicketUpdated}
        />
      )}

      {/* Change Status Modal */}
      {ticket && (
        <ChangeStatusModal
          isOpen={showStatusModal}
          onClose={() => setShowStatusModal(false)}
          ticket={ticket}
          onTicketUpdated={handleTicketUpdated}
        />
      )}
    </div>
  );
}
