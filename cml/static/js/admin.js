function textCell(value) {
    const cell = document.createElement('td');
    cell.textContent = value ?? '';
    return cell;
}

function renderRows(tableSelector, rows, fields) {
    const tbody = document.querySelector(`${tableSelector} tbody`);
    if (!tbody) return;

    tbody.innerHTML = '';
    rows.forEach(item => {
        const row = document.createElement('tr');
        fields.forEach(field => row.appendChild(textCell(item[field])));
        tbody.appendChild(row);
    });
}

async function loadAdminData() {
    try {
        const membersResponse = await fetch('/api/admin/members');
        if (!membersResponse.ok) throw new Error('Failed to fetch members');
        const members = await membersResponse.json();
        renderRows('#members-table', members, ['id', 'name', 'email', 'phone', 'department', 'year', 'status']);

        const contactsResponse = await fetch('/api/admin/contacts');
        if (!contactsResponse.ok) throw new Error('Failed to fetch contacts');
        const contacts = await contactsResponse.json();
        renderRows('#contacts-table', contacts, ['id', 'name', 'email', 'subject', 'message']);
    } catch (error) {
        console.error('Error loading admin data:', error);
        showNotification('Unable to load admin data. Check the server logs.', 'error');
    }
}

document.addEventListener('DOMContentLoaded', loadAdminData);
