
// ========== USER ASSIGNMENT MODAL ==========

async function openAssignUsersModal(training) {
    closeAllModals();

    document.getElementById('assign-modal-training-id').value = training.id;
    document.getElementById('assign-modal-training-title').textContent = training.title;
    document.getElementById('assign-users-modal-overlay').style.display = 'flex';

    try {
        // Fetch all users and training details
        const [usersRes, trainingRes] = await Promise.all([
            api.admin.users(),
            api.admin.training(training.id)
        ]);

        const allUsers = usersRes.data || [];
        const trainingData = trainingRes.data || training;
        const assignedUsers = trainingData.assignees || [];
        const assignedIds = assignedUsers.map(u => u.id);

        // Populate multi-select with unassigned users
        const multiSelect = document.getElementById('user-multi-select');
        const unassignedUsers = allUsers.filter(u => !assignedIds.includes(u.id) && u.active);

        multiSelect.innerHTML = unassignedUsers.length > 0
            ? unassignedUsers.map(u => `<option value="${u.id}">${u.fullName} (${u.email})</option>`).join('')
            : '<option disabled>All users are already assigned</option>';

        // Render assigned users list
        renderAssignedUsersList(assignedUsers, training.id);

    } catch (e) {
        utils.showToast(e.message, 'error');
    }
}

function renderAssignedUsersList(users, trainingId) {
    const container = document.getElementById('assigned-users-list');

    if (!users || users.length === 0) {
        container.innerHTML = '<div class="text-muted text-sm italic p-3">No users assigned yet</div>';
        return;
    }

    container.innerHTML = `
        <div class="grid grid-1 gap-2" style="max-height: 300px; overflow-y: auto;">
            ${users.map(u => `
                <div class="flex-between p-3 bg-gray-50 rounded border">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-primary text-white flex-center font-bold">${u.fullName.charAt(0)}</div>
                        <div>
                            <div class="font-medium">${u.fullName}</div>
                            <div class="text-xs text-muted">${u.email}</div>
                        </div>
                    </div>
                    <button class="btn btn-sm btn-danger remove-user-btn" data-user-id="${u.id}" data-user-name="${u.fullName}">
                        🗑️ Remove
                    </button>
                </div>
            `).join('')}
        </div>
    `;

    // Attach remove handlers
    container.querySelectorAll('.remove-user-btn').forEach(btn => {
        btn.onclick = async () => {
            const userId = btn.dataset.userId;
            const userName = btn.dataset.userName;

            if (!confirm(`Remove ${userName} from this training?`)) return;

            try {
                const res = await api.admin.removeUserFromTraining(trainingId, userId);
                utils.showToast('User removed successfully');

                // Reload modal
                if (res.data) {
                    openAssignUsersModal(res.data);
                }
            } catch (e) {
                utils.showToast(e.message, 'error');
            }
        };
    });
}

// Setup add users button handler
document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('add-selected-users');
    if (addBtn) {
        addBtn.onclick = async () => {
            const trainingId = document.getElementById('assign-modal-training-id').value;
            const select = document.getElementById('user-multi-select');
            const selectedIds = Array.from(select.selectedOptions).map(opt => opt.value);

            if (selectedIds.length === 0) {
                utils.showToast('Please select at least one user', 'warning');
                return;
            }

            try {
                const res = await api.admin.assignUsers(trainingId, selectedIds);
                utils.showToast(`${selectedIds.length} user(s) assigned successfully`);

                // Reload modal
                if (res.data) {
                    openAssignUsersModal(res.data);
                }
            } catch (e) {
                utils.showToast(e.message, 'error');
            }
        };
    }
});
