/* ========================================
   BarberPro - Admin Dashboard
   ======================================== */

const SUPABASE_URL = 'https://xsdgsgfmrxasodufgduz.supabase.coo';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzZGdzZ2Ztcnhhc29kdWZnZHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxNDg5NTksImV4cCI6MjA5MDcyNDk1OX0.3mA1BW5FlSqt3_dsuhBjqozwzHGGUNs9RvLW5DmnvsY';

// Demo credentials (replace with Supabase auth in production)
const ADMIN_CREDENTIALS = {
    email: 'admin@barberpro.com',
    password: 'admin123'
};

let supabase = null;
let allAppointments = [];
let blockedSlots = JSON.parse(localStorage.getItem('barberpro-blocked-slots') || '[]');

try {
    if (typeof supabase !== 'undefined') {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
} catch (e) {
    console.warn('Supabase not initialized. Using localStorage.');
}

// ========================================
// AUTHENTICATION
// ========================================
function checkAuth() {
    const session = sessionStorage.getItem('barberpro-admin-session');
    if (session) {
        const user = JSON.parse(session);
        showDashboard(user.email);
    }
}

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const errorEl = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');

    if (!email || !password) {
        errorEl.textContent = 'Please fill in all fields';
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
    errorEl.textContent = '';

    // Try Supabase auth first
    if (supabase) {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (data?.user) {
                // Check if admin role
                const { data: userData } = await supabase
                    .from('users')
                    .select('role')
                    .eq('id', data.user.id)
                    .single();

                if (userData?.role === 'admin') {
                    sessionStorage.setItem('barberpro-admin-session', JSON.stringify({
                        email: data.user.email,
                        id: data.user.id
                    }));
                    showDashboard(data.user.email);
                } else {
                    errorEl.textContent = 'Access denied. Admin role required.';
                }
            } else {
                errorEl.textContent = 'Invalid email or password';
            }
        } catch (e) {
            console.warn('Supabase auth failed, using demo mode');
            fallbackAuth(email, password, errorEl, btn);
        }
    } else {
        fallbackAuth(email, password, errorEl, btn);
    }
});

function fallbackAuth(email, password, errorEl, btn) {
    if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
        sessionStorage.setItem('barberpro-admin-session', JSON.stringify({
            email: email
        }));
        showDashboard(email);
    } else {
        errorEl.textContent = 'Invalid email or password';
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
}

function showDashboard(email) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboard').classList.add('active');
    document.getElementById('adminEmailDisplay').textContent = email;
    loadAppointments();
    renderBlockedSlots();
}

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    sessionStorage.removeItem('barberpro-admin-session');
    location.reload();
});

// ========================================
// APPOINTMENTS
// ========================================
async function loadAppointments() {
    let appointments = [];

    if (supabase) {
        try {
            const { data, error } = await supabase
                .from('appointments')
                .select('*')
                .order('date', { ascending: true })
                .order('time', { ascending: true });

            if (data) appointments = data;
        } catch (e) {
            console.warn('Supabase fetch failed');
        }
    }

    // Also load from localStorage
    const local = JSON.parse(localStorage.getItem('barberpro-bookings') || '[]');
    appointments = [...appointments, ...local];

    // Remove duplicates by reference_id
    const seen = new Set();
    allAppointments = appointments.filter(apt => {
        const key = apt.reference_id || apt.id;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    }).sort((a, b) => {
        const dateA = new Date(a.date + 'T' + a.time);
        const dateB = new Date(b.date + 'T' + b.time);
        return dateB - dateA;
    });

    updateStats();
    renderAppointments('all');
}

function updateStats() {
    const confirmed = allAppointments.filter(a => a.status === 'confirmed');
    const cancelled = allAppointments.filter(a => a.status === 'cancelled');
    const revenue = confirmed.reduce((sum, a) => sum + (a.price || 0), 0);

    document.getElementById('statTotal').textContent = allAppointments.length;
    document.getElementById('statConfirmed').textContent = confirmed.length;
    document.getElementById('statCancelled').textContent = cancelled.length;
    document.getElementById('statRevenue').textContent = `$${revenue}`;
}

function renderAppointments(filter) {
    const container = document.getElementById('appointmentsList');
    if (!container) return;

    let filtered = allAppointments;
    if (filter !== 'all') {
        filtered = allAppointments.filter(a => a.status === filter);
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>No ${filter !== 'all' ? filter : ''} appointments found</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(apt => {
        const dateObj = new Date(apt.date + 'T00:00:00');
        const formattedDate = dateObj.toLocaleDateString('en-US', {
            weekday: 'short', month: 'short', day: 'numeric'
        });

        const [h, m] = apt.time.split(':');
        const hour = parseInt(h);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour > 12 ? hour - 12 : hour;
        const formattedTime = `${displayHour}:${m} ${ampm}`;

        return `
            <div class="appointment-item" data-id="${apt.reference_id || apt.id}">
                <div class="apt-client">
                    <h4>${apt.name}</h4>
                    <span><i class="fas fa-phone"></i> ${apt.phone}</span>
                </div>
                <div class="apt-service">${apt.service} — $${apt.price}</div>
                <div class="apt-datetime">
                    <div class="date"><i class="far fa-calendar"></i> ${formattedDate}</div>
                    <div class="time"><i class="far fa-clock"></i> ${formattedTime}</div>
                </div>
                <div class="apt-status ${apt.status}">${apt.status}</div>
                <div class="apt-actions">
                    ${apt.status === 'pending' ? `
                        <button class="apt-action-btn accept" onclick="updateStatus('${apt.reference_id || apt.id}', 'confirmed')" title="Accept">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="apt-action-btn cancel" onclick="updateStatus('${apt.reference_id || apt.id}', 'cancelled')" title="Cancel">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    ${apt.status === 'confirmed' ? `
                        <button class="apt-action-btn cancel" onclick="updateStatus('${apt.reference_id || apt.id}', 'cancelled')" title="Cancel">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    ${apt.status === 'cancelled' ? `
                        <button class="apt-action-btn delete" onclick="deleteAppointment('${apt.reference_id || apt.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAppointments(btn.dataset.filter);
    });
});

async function updateStatus(id, status) {
    const apt = allAppointments.find(a => (a.reference_id || a.id) === id);
    if (!apt) return;

    apt.status = status;

    if (supabase && apt.id && !apt.reference_id) {
        await supabase
            .from('appointments')
            .update({ status })
            .eq('id', apt.id);
    }

    // Update localStorage
    let bookings = JSON.parse(localStorage.getItem('barberpro-bookings') || '[]');
    const idx = bookings.findIndex(b => (b.reference_id || b.id) === id);
    if (idx !== -1) {
        bookings[idx].status = status;
        localStorage.setItem('barberpro-bookings', JSON.stringify(bookings));
    }

    updateStats();
    renderAppointments(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
}

async function deleteAppointment(id) {
    if (!confirm('Are you sure you want to permanently delete this appointment?')) return;

    allAppointments = allAppointments.filter(a => (a.reference_id || a.id) !== id);

    if (supabase) {
        const apt = allAppointments.find(a => (a.reference_id || a.id) === id);
        if (apt && apt.id && !apt.reference_id) {
            await supabase.from('appointments').delete().eq('id', apt.id);
        }
    }

    let bookings = JSON.parse(localStorage.getItem('barberpro-bookings') || '[]');
    bookings = bookings.filter(b => (b.reference_id || b.id) !== id);
    localStorage.setItem('barberpro-bookings', JSON.stringify(bookings));

    updateStats();
    renderAppointments(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
}

// ========================================
// BLOCKED TIME SLOTS
// ========================================
function renderBlockedSlots() {
    const container = document.getElementById('blockedSlotsGrid');
    if (!container) return;

    const slots = [];
    for (let h = 9; h < 20; h++) {
        for (let m = 0; m < 60; m += 30) {
            const hour = h > 12 ? h - 12 : h;
            const ampm = h >= 12 ? 'PM' : 'AM';
            const display = `${hour}:${m === 0 ? '00' : m} ${ampm}`;
            const value = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
            slots.push({ display, value });
        }
    }

    container.innerHTML = slots.map(slot => {
        const isBlocked = blockedSlots.includes(slot.value);
        return `
            <div class="time-slot-admin ${isBlocked ? 'blocked' : ''}"
                 data-time="${slot.value}"
                 onclick="toggleBlockedSlot('${slot.value}')">
                ${slot.display}
            </div>
        `;
    }).join('');
}

function toggleBlockedSlot(time) {
    const idx = blockedSlots.indexOf(time);
    if (idx === -1) {
        blockedSlots.push(time);
    } else {
        blockedSlots.splice(idx, 1);
    }
    localStorage.setItem('barberpro-blocked-slots', JSON.stringify(blockedSlots));
    renderBlockedSlots();
}

// ========================================
// INIT
// ========================================
checkAuth();