'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/Toaster';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface Department {
  id: string;
  name: string;
  tag: string;
}

export default function CreateTicketPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
  });
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [filteredDepartments, setFilteredDepartments] = useState<Department[]>([]);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 });
  const [currentMentionStart, setCurrentMentionStart] = useState(-1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const getCaretCoordinates = (element: HTMLTextAreaElement, position: number) => {
    const div = document.createElement('div');
    const style = getComputedStyle(element);
    const computed = [
      'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'letterSpacing', 'textTransform',
      'wordSpacing', 'textIndent', 'whiteSpace', 'lineHeight', 'paddingTop', 'paddingLeft',
      'paddingRight', 'paddingBottom', 'borderTop', 'borderLeft', 'borderRight', 'borderBottom',
      'borderTopStyle', 'borderLeftStyle', 'borderRightStyle', 'borderBottomStyle',
      'borderTopWidth', 'borderLeftWidth', 'borderRightWidth', 'borderBottomWidth',
      'boxSizing', 'width', 'height', 'overflowX', 'overflowY'
    ];

    computed.forEach(prop => {
      div.style[prop as any] = style[prop as any];
    });

    div.style.position = 'absolute';
    div.style.visibility = 'hidden';
    div.style.whiteSpace = 'pre-wrap';
    div.style.wordWrap = 'break-word';
    div.style.top = '0px';
    div.style.left = '0px';

    document.body.appendChild(div);

    const textContent = element.value.substring(0, position);
    div.textContent = textContent;

    const span = document.createElement('span');
    span.textContent = element.value.substring(position) || '.';
    div.appendChild(span);

    const coordinates = {
      top: span.offsetTop,
      left: span.offsetLeft,
      height: span.offsetHeight
    };

    document.body.removeChild(div);
    return coordinates;
  };

  const calculateCursorPosition = useCallback(() => {
    if (!textareaRef.current || currentMentionStart === -1) return;

    const textarea = textareaRef.current;
    const textareaRect = textarea.getBoundingClientRect();
    
    // Get caret coordinates for the @ position
    const caretCoords = getCaretCoordinates(textarea, currentMentionStart + 1); // +1 to position after @
    
    setMentionPosition({
      top: textareaRect.top + window.scrollY + caretCoords.top + caretCoords.height + 5,
      left: textareaRect.left + window.scrollX + caretCoords.left
    });
  }, [currentMentionStart]);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const textarea = textareaRef.current;
      const dropdown = document.querySelector('.mention-dropdown');
      
      if (textarea && !textarea.contains(target) && (!dropdown || !dropdown.contains(target))) {
        setShowMentionDropdown(false);
      }
    };

    const handleResize = () => {
      if (showMentionDropdown) {
        calculateCursorPosition();
      }
    };

    if (showMentionDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', handleResize);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize);
    };
  }, [showMentionDropdown, calculateCursorPosition]);

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/departments');
      setDepartments(response.data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.post('/tickets', formData);
      toast.success('Ticket created successfully!');
      router.push('/dashboard/tickets');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create ticket');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const detectMention = (text: string, cursorPosition: number) => {
    const textBeforeCursor = text.substring(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex === -1) {
      setShowMentionDropdown(false);
      return;
    }

    const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1);
    
    // Check if there's a space or newline after @, which would close the mention
    if (textAfterAt.includes(' ') || textAfterAt.includes('\n')) {
      setShowMentionDropdown(false);
      return;
    }

    // Show mention dropdown and filter departments
    setCurrentMentionStart(lastAtIndex);
    setMentionQuery(textAfterAt);
    filterDepartments(textAfterAt);
    setShowMentionDropdown(true);
    
    // Calculate position immediately after setting states
    setTimeout(calculateCursorPosition, 0);
  };

  const filterDepartments = (query: string) => {
    // Get all departments that are already mentioned in the description
    const mentionedTags = formData.description.match(/@\w+/g) || [];
    const mentionedTagsLower = mentionedTags.map(tag => tag.toLowerCase());
    
    // Filter out already mentioned departments
    const availableDepartments = departments.filter(dept => 
      !mentionedTagsLower.includes(`@${dept.tag.toLowerCase()}`)
    );
    
    if (!query) {
      setFilteredDepartments(availableDepartments);
    } else {
      const filtered = availableDepartments.filter(dept => 
        dept.name.toLowerCase().includes(query.toLowerCase()) ||
        dept.tag.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredDepartments(filtered);
    }
  };

  const handleTextareaKeyUp = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setShowMentionDropdown(false);
      return;
    }

    const target = e.target as HTMLTextAreaElement;
    detectMention(target.value, target.selectionStart);
  };

  const handleTextareaClick = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    detectMention(target.value, target.selectionStart);
  };

  const selectDepartment = (dept: Department) => {
    if (!textareaRef.current || currentMentionStart === -1) {
      return;
    }

    const textarea = textareaRef.current;
    const text = formData.description;
    const beforeMention = text.substring(0, currentMentionStart);
    const afterCursor = text.substring(textarea.selectionStart);
    const newText = beforeMention + `@${dept.tag} ` + afterCursor;
    
    // Update form data first
    setFormData(prev => ({
      ...prev,
      description: newText,
    }));
    
    setShowMentionDropdown(false);
    
    // Focus and position cursor after state update
    setTimeout(() => {
      const newCursorPos = beforeMention.length + dept.tag.length + 2;
      if (textareaRef.current) {
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = newCursorPos;
        textareaRef.current.focus();
      }
    }, 0);
  };

  const insertDepartmentTag = (tag: string) => {
    const textarea = document.getElementById('description') as HTMLTextAreaElement;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = formData.description;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newText = before + `@${tag} ` + after;
    
    setFormData({
      ...formData,
      description: newText,
    });
    
    // Restore cursor position
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = start + tag.length + 2;
      textarea.focus();
    }, 0);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-4">
        <Link
          href="/dashboard/tickets"
          className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create New Ticket</h1>
          <p className="mt-2 text-gray-600">Submit a new support request</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 text-black">
          <form onSubmit={handleSubmit} className="card space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Title *
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                className="input-field w-full"
                placeholder="Brief description of the issue"
                value={formData.title}
                onChange={handleChange}
                disabled={isLoading}
              />
            </div>

            <div className="relative">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                ref={textareaRef}
                id="description"
                name="description"
                required
                rows={8}
                className="input-field w-full resize-none"
                placeholder="Detailed description of the issue. Type @ to mention departments and route your ticket to the right team."
                value={formData.description}
                onChange={handleChange}
                onKeyUp={handleTextareaKeyUp}
                onClick={handleTextareaClick}
                disabled={isLoading}
              />
              
              {/* Mention Dropdown */}
              {showMentionDropdown && filteredDepartments.length > 0 && (
                <div 
                  className="mention-dropdown fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto min-w-[200px]"
                  style={{
                    top: `${mentionPosition.top}px`,
                    left: `${mentionPosition.left}px`
                  }}
                >
                  {filteredDepartments.map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        selectDepartment(dept);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0 focus:outline-none focus:bg-blue-50"
                    >
                      <div className="font-medium text-gray-900">{dept.name}</div>
                      <div className="text-sm text-gray-500">@{dept.tag}</div>
                    </button>
                  ))}
                </div>
              )}
              
              <p className="mt-2 text-sm text-gray-500">
                Tip: Type @ to mention departments and route your ticket to the right team. Available departments are listed on the right.
              </p>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                id="priority"
                name="priority"
                className="input-field w-full"
                value={formData.priority}
                onChange={handleChange}
                disabled={isLoading}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div className="flex items-center justify-end space-x-4 pt-6 border-t">
              <Link
                href="/dashboard/tickets"
                className="btn-secondary"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary flex items-center"
              >
                {isLoading ? <LoadingSpinner size="small" /> : 'Create Ticket'}
              </button>
            </div>
          </form>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Department Tags */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Available Department Tags</h3>
            {departments.length > 0 ? (
              <div className="space-y-2">
                {departments.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => insertDepartmentTag(dept.tag)}
                    className="w-full text-left p-3 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{dept.name}</div>
                        <div className="text-sm text-gray-500">@{dept.tag}</div>
                      </div>
                      <div className="text-xs text-primary-600">Click to insert</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No departments available</p>
            )}
          </div>

          {/* Guidelines */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <AlertCircle className="h-5 w-5 mr-2 text-blue-500" />
              Guidelines
            </h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div>
                <strong>Title:</strong> Keep it concise and descriptive
              </div>
              <div>
                <strong>Description:</strong> Provide detailed information including:
                <ul className="mt-1 ml-4 list-disc space-y-1">
                  <li>Steps to reproduce (if applicable)</li>
                  <li>Expected vs actual behavior</li>
                  <li>Any error messages</li>
                  <li>Screenshots or attachments (if needed)</li>
                </ul>
              </div>
              <div>
                <strong>Department Tags:</strong> Use @department tags to route your ticket to the appropriate team
              </div>
              <div>
                <strong>Priority:</strong>
                <ul className="mt-1 ml-4 list-disc space-y-1">
                  <li><strong>Urgent:</strong> System down, critical business impact</li>
                  <li><strong>High:</strong> Major functionality affected</li>
                  <li><strong>Medium:</strong> Minor functionality affected</li>
                  <li><strong>Low:</strong> Enhancement or minor issue</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
