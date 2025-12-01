// Application Constants
const STATUS_OPTIONS = [
    'Dispatched',
    'En Route',
    'At Scene',
    'Transporting',
    'At Destination',
    'Available'
];

const INCIDENT_TYPES = ['BLS', 'ALS', 'CCT', 'SCT'];
const STORAGE_KEY = 'emergency_response_incidents';
const INCIDENT_TEMPLATE = {
    id: '',
    number: '',
    pickupLocation: '',
    destination: '',
    resource: '',
    type: 'BLS',
    status: 'Dispatched',
    notes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    history: []
};

// DOM Elements
const incidentForm = document.getElementById('incident-form');
const incidentBody = document.getElementById('incident-body');
const statusModal = document.getElementById('statusModal');
const statusHistoryModal = document.getElementById('statusHistoryModal');
const closeButtons = document.querySelectorAll('.close');
const historyList = document.getElementById('historyList');
const statusSelect = document.getElementById('statusSelect');
const statusNotes = document.getElementById('statusNotes');
const saveStatusBtn = document.getElementById('saveStatusBtn');
const cancelStatusBtn = document.getElementById('cancelStatusBtn');
const exportBtn = document.getElementById('exportBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const lastUpdatedSpan = document.getElementById('lastUpdated');

// State
let currentIncidentId = null;
let deleteIncidentId = null; // Track which incident is being deleted

/**
 * Shows a notification message
 * @param {string} message - The message to display
 * @param {string} [type='success'] - The type of notification (success, error, warning)
 * @param {number} [duration=3000] - Duration in milliseconds to show the notification
 */
function showNotification(message, type = 'success', duration = 3000) {
    const notification = document.getElementById('notification');
    if (!notification) return;
    
    // Clear any existing notifications
    notification.className = 'notification';
    
    // Set message and type
    notification.textContent = message;
    notification.classList.add(type);
    
    // Show the notification
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Hide the notification after duration
    setTimeout(() => {
        notification.classList.remove('show');
    }, duration);
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Set initial last updated time
    updateLastUpdatedTime();
    
    // Load incidents and set up event listeners
    loadIncidents();
    setupEventListeners();
});

/**
 * Sets up all event listeners for the application
 */
function setupEventListeners() {
    // Form submission
    if (incidentForm) {
        incidentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await createIncident();
        });
    }

    // Close modals when clicking the X
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (statusModal) statusModal.style.display = 'none';
            if (statusHistoryModal) statusHistoryModal.style.display = 'none';
        });
    });

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === statusModal) {
            statusModal.style.display = 'none';
        }
        if (e.target === statusHistoryModal) {
            statusHistoryModal.style.display = 'none';
        }
    });

    // Update status button
    const saveStatusBtn = document.getElementById('saveStatusBtn');
    if (saveStatusBtn) {
        saveStatusBtn.addEventListener('click', async () => {
            if (!currentIncidentId) return;
            
            const newStatus = statusSelect.value;
            const notes = statusNotes.value.trim();
            
            if (newStatus) {
                await updateIncidentStatus(currentIncidentId, newStatus, notes);
                statusModal.style.display = 'none';
                statusNotes.value = '';
                currentIncidentId = null;
            }
        });
    }

    // Export button
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToCSV);
    }

    // Clear all data button
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
            showDeleteAllConfirmation();
        });
    }

    // Delete confirmation modal buttons
    const deleteModal = document.getElementById('deleteModal');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

    if (confirmDeleteBtn && cancelDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', async () => {
            if (deleteIncidentId) {
                if (deleteIncidentId === 'ALL') {
                    await clearAllData();
                } else {
                    await performDeleteIncident(deleteIncidentId);
                }
                deleteModal.style.display = 'none';
                deleteIncidentId = null;
            }
        });

        cancelDeleteBtn.addEventListener('click', () => {
            deleteModal.style.display = 'none';
            deleteIncidentId = null;
        });
    }

    // Close delete modal when clicking the X
    if (deleteModal) {
        const closeBtn = deleteModal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                deleteModal.style.display = 'none';
                deleteIncidentId = null;
            });
        }
        
        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === deleteModal) {
                deleteModal.style.display = 'none';
                deleteIncidentId = null;
            }
        });
    }
}

/**
 * Retrieves all incidents from local storage
 * @returns {Array} Array of incident objects
 */
function getIncidents() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error retrieving incidents:', error);
        return [];
    }
}

/**
 * Saves incidents to local storage
 * @param {Array} incidents - Array of incident objects to save
 */
function saveIncidents(incidents) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
    } catch (error) {
        console.error('Error saving incidents:', error);
        alert('Failed to save incidents. Please try again.');
    }
}

// CRUD Operations
async function createIncident() {
    try {
        // Get and sanitize form inputs
        const number = escapeHtml(document.getElementById('number').value.trim());
        const pickupLocation = escapeHtml(document.getElementById('pickupLocation').value.trim());
        const destination = escapeHtml(document.getElementById('destination').value.trim());
        const resource = escapeHtml(document.getElementById('resource').value.trim());
        const type = escapeHtml(document.getElementById('type').value);
        const status = escapeHtml(document.getElementById('status').value);
        const notes = escapeHtml(document.getElementById('notes').value.trim());

        // Validate required fields
        if (!pickupLocation || !destination || !resource) {
            alert('Please fill in all required fields');
            return;
        }

        const incidents = getIncidents();
        const newIncident = {
            ...INCIDENT_TEMPLATE,
            id: Date.now().toString(),
            number: number || `INC-${incidents.length + 1}`,
            pickupLocation,
            destination,
            resource,
            type,
            status,
            notes,
            history: [{
                status,
                timestamp: new Date().toISOString(),
                notes: 'Incident created'
            }]
        };

        incidents.push(newIncident);
        saveIncidents(incidents);
        await loadIncidents();
        incidentForm.reset();
    } catch (error) {
        console.error('Error creating incident:', error);
        alert('Failed to create incident. Please try again.');
    }
}

/**
 * Updates the status of an incident
 * @param {string} id - The ID of the incident to update
 * @param {string} newStatus - The new status
 * @param {string} [notes=''] - Optional notes about the status change
 * @returns {Promise<boolean>} Whether the update was successful
 */
async function updateIncidentStatus(id, newStatus, notes = '') {
    try {
        if (!id || !newStatus) {
            console.error('Missing required parameters for updateIncidentStatus');
            return false;
        }

        const incidents = getIncidents();
        const incidentIndex = incidents.findIndex(incident => incident.id === id);
        
        if (incidentIndex === -1) {
            console.error(`Incident with ID ${id} not found`);
            return false;
        }

        const incident = incidents[incidentIndex];
        const oldStatus = incident.status;
        const now = new Date().toISOString();
        
        // Don't update if status hasn't changed
        if (oldStatus === newStatus) {
            console.log(`Status is already "${newStatus}", no update needed.`);
            return true;
        }
        
        // Update incident status and timestamps
        incident.status = newStatus;
        incident.updatedAt = now;
        incident.statusUpdatedAt = now;
        
        // Initialize history if it doesn't exist
        if (!incident.history) {
            incident.history = [];
        }
        
        // Add to history only if status has actually changed
        incident.history.push({
            status: newStatus,
            previousStatus: oldStatus,
            timestamp: now,
            notes: notes || `Status changed from ${oldStatus} to ${newStatus}`,
            changedBy: 'User'
        });
        
        // Save and refresh
        saveIncidents(incidents);
        await loadIncidents();
        updateLastUpdatedTime();
        return true;
    } catch (error) {
        console.error('Error updating incident status:', error);
        alert('Failed to update incident status. Please try again.');
        return false;
    }
}

function showDeleteConfirmation(id) {
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        deleteIncidentId = id;
        deleteModal.style.display = 'block';
    }
}

async function showDeleteAllConfirmation() {
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        deleteIncidentId = 'ALL';
        const message = deleteModal.querySelector('p');
        if (message) {
            message.textContent = 'Are you sure you want to delete ALL incidents? This action cannot be undone.';
        }
        deleteModal.style.display = 'block';
    }
}

async function performDeleteIncident(id) {
    try {
        const incidents = getIncidents();
        const incidentToDelete = incidents.find(inc => inc.id === id);
        if (!incidentToDelete) {
            showNotification('Incident not found', 'error');
            return;
        }
        
        const updatedIncidents = incidents.filter(inc => inc.id !== id);
        saveIncidents(updatedIncidents);
        loadIncidents();
        
        // Show success notification
        showNotification(`Incident #${incidentToDelete.number || incidentToDelete.id} has been deleted.`);
    } catch (error) {
        console.error('Error deleting incident:', error);
        showNotification('Failed to delete incident', 'error');
    }
}

function deleteIncident(id) {
    showDeleteConfirmation(id);
}

function clearAllData() {
    localStorage.removeItem(STORAGE_KEY);
    loadIncidents();
    showNotification('All incidents have been deleted.', 'success');
}

// Update the last updated time display
function updateLastUpdatedTime() {
    if (lastUpdatedSpan) {
        lastUpdatedSpan.textContent = formatDateTime(new Date().toISOString());
    }
}

// UI Updates
function loadIncidents() {
    try {
        const incidents = getIncidents();
        incidentBody.innerHTML = '';

        if (incidents.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = '<td colspan="9" style="text-align: center;">No incidents found</td>';
            incidentBody.appendChild(row);
            return;
        }

        incidents.forEach(incident => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${escapeHtml(incident.number || incident.id)}</td>
                <td>${escapeHtml(incident.pickupLocation)}</td>
                <td>${escapeHtml(incident.destination || 'N/A')}</td>
                <td>${escapeHtml(incident.resource)}</td>
                <td>${escapeHtml(incident.type)}</td>
                <td class="status-${incident.status.replace(/\s+/g, '-').toLowerCase()}">${escapeHtml(incident.status)}</td>
                <td>${formatDateTime(incident.updatedAt || incident.time)}</td>
                <td class="action-buttons">
                    <button class="btn btn-sm btn-primary" onclick="updateStatus('${escapeHtml(incident.id)}', '${escapeHtml(incident.status).replace(/'/g, "\\'")}')">Update Status</button>
                    <button onclick="deleteIncident('${incident.id}')" class="btn btn-danger btn-sm" data-incident-id="${incident.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                    <button class="btn btn-sm btn-secondary" onclick="viewHistory('${escapeHtml(incident.id)}')">History</button>
                </td>
            `;
            incidentBody.appendChild(row);
        });
        
        // Update last updated time whenever incidents are loaded
        updateLastUpdatedTime();
    } catch (error) {
        console.error('Error loading incidents:', error);
        alert('Failed to load incidents. Please refresh the page.');
    }
}

function updateStatus(id, currentStatus) {
    const modal = document.getElementById('statusModal');
    const statusSelect = document.getElementById('statusSelect');
    const statusNotes = document.getElementById('statusNotes');
    
    // Store the current incident ID
    currentIncidentId = id;
    
    // Clear previous options and add current status options
    statusSelect.innerHTML = '';
    STATUS_OPTIONS.forEach(option => {
        const optionElement = document.createElement('option');
        optionElement.value = option;
        optionElement.textContent = option;
        if (option === currentStatus) {
            optionElement.selected = true;
        }
        statusSelect.appendChild(optionElement);
    });
    
    // Clear previous notes
    statusNotes.value = '';
    
    // Show the modal
    modal.style.display = 'block';
    
    // Set up save button handler
    const saveHandler = async () => {
        const success = await updateIncidentStatus(id, statusSelect.value, statusNotes.value);
        if (success) {
            modal.style.display = 'none';
            updateLastUpdatedTime();
        }
    };
    
    // Remove previous event listeners
    saveStatusBtn.replaceWith(saveStatusBtn.cloneNode(true));
    const newSaveBtn = document.getElementById('saveStatusBtn');
    newSaveBtn.addEventListener('click', saveHandler);
    
    // Handle Enter key in notes
    statusNotes.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveHandler();
        }
    };
}

function viewHistory(id) {
    try {
        const incidents = getIncidents();
        const incident = incidents.find(inc => inc.id === id);
        
        if (!incident) {
            alert('Incident not found');
            return;
        }
        
        // Use history array or fallback to empty array if it doesn't exist
        const historyData = Array.isArray(incident.history) ? [...incident.history] : [];
        
        if (historyData.length === 0) {
            alert('No history available for this incident');
            return;
        }
        
        const historyList = document.getElementById('historyList');
        if (!historyList) return;
        
        // Clear existing content
        while (historyList.firstChild) {
            historyList.removeChild(historyList.firstChild);
        }
        
        // Sort history by date (newest first) and remove duplicates based on timestamp
        const uniqueHistory = [];
        const seenTimestamps = new Set();
        
        const sortedHistory = [...historyData]
            .sort((a, b) => 
                new Date(b.timestamp || b.changedAt) - new Date(a.timestamp || a.changedAt)
            )
            .filter(entry => {
                const timestamp = entry.timestamp || entry.changedAt;
                if (!timestamp || seenTimestamps.has(timestamp)) return false;
                seenTimestamps.add(timestamp);
                return true;
            });
        
        // Populate history list
        sortedHistory.forEach(entry => {
            const item = document.createElement('li');
            const timestamp = entry.timestamp || entry.changedAt;
            const changedBy = entry.changedBy || 'System';
            const notes = entry.notes ? ` - ${entry.notes}` : '';
            
            item.innerHTML = `
                <div class="history-item">
                    <span class="history-status">${escapeHtml(entry.status)}</span>
                    <span class="history-time">${formatDateTime(timestamp)}</span>
                    <span class="history-user">${escapeHtml(changedBy)}</span>
                    ${notes ? `<div class="history-notes">${escapeHtml(entry.notes)}</div>` : ''}
                </div>
            `;
            historyList.appendChild(item);
        });
        
        // Show the history modal
        document.getElementById('statusHistoryModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading history:', error);
        alert('Failed to load incident history. Please try again.');
    }
}

// Utility Functions
function formatDateTime(isoString) {
    if (!isoString) return 'N/A';
    try {
        const date = new Date(isoString);
        if (isNaN(date.getTime())) return 'Invalid date';
        
        // Format: MM/DD/YYYY, HH:MM:SS AM/PM
        return date.toLocaleString('en-US', {
            month: '2-digit',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
    } catch (error) {
        console.error('Error formatting date:', error, 'Input:', isoString);
        return 'Invalid date';
    }
}

function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Format date for CSV in ISO 8601 format (Excel compatible)
function formatCSVDate(isoString) {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        if (isNaN(date.getTime())) return '';
        
        // Format as YYYY-MM-DD HH:MM:SS for better Excel compatibility
        const pad = n => String(n).padStart(2, '0');
        const dateStr = [
            date.getFullYear(),
            pad(date.getMonth() + 1),
            pad(date.getDate())
        ].join('-');
        
        const timeStr = [
            pad(date.getHours()),
            pad(date.getMinutes()),
            pad(date.getSeconds())
        ].join(':');
        
        return `${dateStr} ${timeStr}`;
    } catch (e) {
        console.error('Error formatting date:', e);
        return '';
    }
}

// Calculate duration between two dates in minutes
function calculateDuration(start, end) {
    if (!start || !end) return 0;
    try {
        const diffMs = new Date(end) - new Date(start);
        return Math.round(diffMs / 60000); // Convert to minutes
    } catch (e) {
        console.error('Error calculating duration:', e);
        return 0;
    }
}

// Escape CSV value to handle special characters and wrap in quotes if needed
function escapeCsvValue(value) {
    if (value === null || value === undefined) {
        return '';
    }
    
    // Convert to string and escape any existing quotes
    const stringValue = String(value).replace(/"/g, '""');
    
    // Always wrap in quotes to handle commas, newlines, and quotes
    return `"${stringValue}"`;
}

// Format duration in minutes to HH:MM:SS format
function formatDuration(minutes) {
    if (minutes === null || minutes === undefined || isNaN(minutes)) return '';
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    const secs = Math.floor((minutes * 60) % 60);
    return [
        String(hours).padStart(2, '0'),
        String(mins).padStart(2, '0'),
        String(secs).padStart(2, '0')
    ].join(':');
}

// Export to CSV with enhanced layout and Excel compatibility
function exportToCSV() {
    try {
        const incidents = getIncidents();
        
        if (!incidents || incidents.length === 0) {
            alert('No incidents available to export');
            return;
        }
        
        // Define sections and their columns with improved headers
        const sections = [
            {
                name: 'Incident Information',
                columns: [
                    { id: 'id', header: 'Incident ID', required: true },
                    { id: 'number', header: 'Incident Number' },
                    { id: 'type', header: 'Incident Type' },
                    { id: 'priority', header: 'Priority Level' },
                    { id: 'status', header: 'Current Status' },
                    { 
                        id: 'createdAt', 
                        header: 'Creation Date/Time', 
                        formatter: formatCSVDate,
                        required: true 
                    },
                    { 
                        id: 'updatedAt', 
                        header: 'Last Updated', 
                        formatter: formatCSVDate 
                    },
                    { 
                        id: 'duration', 
                        header: 'Duration (HH:MM:SS)',
                        formatter: (_, incident) => {
                            const mins = calculateDuration(incident.createdAt, incident.updatedAt);
                            return formatDuration(mins);
                        }
                    }
                ]
            },
            {
                name: 'Location Details',
                columns: [
                    { id: 'pickupLocation', header: 'Pickup Location' },
                    { id: 'destination', header: 'Destination' },
                    { id: 'address', header: 'Full Address' },
                    { id: 'coordinates', header: 'Coordinates' }
                ]
            },
            {
                name: 'Resource Allocation',
                columns: [
                    { id: 'resource', header: 'Assigned Resource' },
                    { id: 'assignedTo', header: 'Assigned Personnel' },
                    { id: 'department', header: 'Department' },
                    { id: 'contactNumber', header: 'Contact Number' }
                ]
            }
        ];
        
        // Get all unique status types across all incidents
        const allStatusTypes = [...new Set(incidents.flatMap(incident => 
            (incident.history || []).map(h => h.status)
        ))].filter(Boolean);

        // Add status history section if there are any statuses
        if (allStatusTypes.length > 0) {
            sections.push({
                name: 'Status History',
                columns: allStatusTypes.flatMap(status => [
                    { 
                        id: `status_${status}`, 
                        header: `${status} Timestamp`,
                        getValue: (incident) => {
                            const historyItem = (incident.history || []).find(h => h.status === status);
                            return historyItem ? formatCSVDate(historyItem.timestamp) : '';
                        }
                    },
                    { 
                        id: `notes_${status}`, 
                        header: `${status} Notes`,
                        getValue: (incident) => {
                            const historyItem = (incident.history || []).find(h => h.status === status);
                            return historyItem?.notes || '';
                        }
                    },
                    { 
                        id: `changed_by_${status}`, 
                        header: `${status} Updated By`,
                        getValue: (incident) => {
                            const historyItem = (incident.history || []).find(h => h.status === status);
                            return historyItem?.changedBy || '';
                        }
                    }
                ])
            });
        }

        // Generate CSV content
        const csvRows = [];
        
        // Add UTF-8 BOM for Excel compatibility
        csvRows.push('\uFEFF');
        
        // Add headers
        const headers = [];
        sections.forEach(section => {
            section.columns.forEach(col => {
                headers.push(escapeCsvValue(col.header));
            });
        });
        csvRows.push(headers.join(','));

        // Add data rows
        for (const incident of incidents) {
            const row = [];
            
            for (const section of sections) {
                for (const col of section.columns) {
                    let value;
                    
                    if (col.getValue) {
                        value = col.getValue(incident);
                    } else if (col.formatter) {
                        value = col.formatter(incident[col.id], incident);
                    } else {
                        value = incident[col.id];
                    }
                    
                    row.push(escapeCsvValue(value));
                }
            }
            
            csvRows.push(row.join(','));
        }
        
        // Add summary information
        if (incidents.length > 1) {
            const summary = [
                `Total Incidents: ${incidents.length}`,
                `Generated: ${new Date().toISOString()}`,
                `Status Counts: ${JSON.stringify(
                    incidents.reduce((acc, { status }) => {
                        acc[status] = (acc[status] || 0) + 1;
                        return acc;
                    }, {})
                )}`
            ];
            
            csvRows.push('');
            csvRows.push(escapeCsvValue('SUMMARY'));
            summary.forEach(item => {
                csvRows.push(escapeCsvValue(item));
            });
        }
        
        // Create and trigger download
        const csvContent = csvRows.join('\r\n');
        const timestamp = new Date().toISOString()
            .replace(/[:.]/g, '-')
            .replace('T', '_')
            .slice(0, 19);
            
        const blob = new Blob([csvContent], { 
            type: 'text/csv;charset=utf-8;' 
        });
        
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `emergency_incidents_${timestamp}.csv`);
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 100);
        
    } catch (error) {
        console.error('Error exporting to CSV:', error);
        alert(`Error exporting data: ${error.message}`);
    }
}

// Set up export button
document.addEventListener('DOMContentLoaded', () => {
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToCSV);
    }
});

// Make functions available globally
window.updateStatus = updateStatus;
window.deleteIncident = deleteIncident;
window.viewHistory = viewHistory;
window.exportToCSV = exportToCSV;
window.clearAllData = clearAllData;
