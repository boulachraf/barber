/* ========================================
   BarberPro Booking - Main Application
   ======================================== */

// ========================================
// SUPABASE CONFIGURATION
// ========================================
const SUPABASE_URL = 'https://xsdgsgfmrxasodufgduz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzZGdzZ2Ztcnhhc29kdWZnZHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxNDg5NTksImV4cCI6MjA5MDcyNDk1OX0.3mA1BW5FlSqt3_dsuhBjqozwzHGGUNs9RvLW5DmnvsY';

let supabaseClient = null;

try {
    if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
} catch (e) {
    console.warn('Supabase not initialized. Using localStorage fallback.');
}

// ========================================
// APP STATE
// ========================================
const state = {
    selectedService: null,
    selectedPrice: null,
    selectedDuration: null,
    selectedDate: null,
    selectedTime: null,
    currentStep: 1,
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    bookedSlots: {},
    theme: localStorage.getItem('barberpro-theme') || 'dark'
};

// ========================================
// PRELOADER
// ========================================
window.addEventListener('load', () => {
    setTimeout(() => {
        document.getElementById('preloader').classList.add('hidden');
    }, 1500);
    initApp();
});

// ========================================
// INITIALIZATION
// ========================================
function initApp() {
    setTheme(state.theme);
    initNavigation();
    initThemeToggle();
    initScrollAnimations();
    initHeroAnimations();
    initTestimonialsSlider();
    initBooking();
    loadBookedSlots();
}

// ========================================
// THEME MANAGEMENT
// ========================================
function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;
    localStorage.setItem('barberpro-theme', theme);
    const icon = document.querySelector('#themeToggle i');
    if (icon) {
        icon.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
}

function initThemeToggle() {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
        const newTheme = state.theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
    });
}

// ========================================
// NAVIGATION
// ========================================
function initNavigation() {
    const navbar = document.getElementById('navbar');
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    const closeMenu = document.getElementById('closeMenu');
    const overlay = document.getElementById('menuOverlay');

    // Scroll effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // Active link
        updateActiveLink();
    });

    // Hamburger
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        overlay.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    });

    function closeMobileMenu() {
        hamburger.classList.remove('active');
        mobileMenu.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    if (closeMenu) closeMenu.addEventListener('click', closeMobileMenu);
    if (overlay) overlay.addEventListener('click', closeMobileMenu);

    // Close on link click
    document.querySelectorAll('.mobile-nav-links a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

function updateActiveLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-links a:not(.nav-book-btn)');
    let current = '';

    sections.forEach(section => {
        const sectionTop = section.offsetTop - 150;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
}

// ========================================
// SCROLL ANIMATIONS
// ========================================
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    // Add animation classes to elements
    document.querySelectorAll('.service-card, .about-feature, .testimonial-card, .about-grid, .section-header').forEach(el => {
        el.classList.add('animate-on-scroll');
        observer.observe(el);
    });
}

// ========================================
// HERO COUNTER ANIMATION
// ========================================
function initHeroAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounters();
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    const stats = document.querySelector('.hero-stats');
    if (stats) observer.observe(stats);
}

function animateCounters() {
    document.querySelectorAll('.stat-number').forEach(counter => {
        const target = parseInt(counter.dataset.count);
        const duration = 2000;
        const start = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(eased * target);

            counter.textContent = current >= 1000 ? (current / 1000).toFixed(1) + 'K+' : current + '+';

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    });
}

// ========================================
// TESTIMONIALS SLIDER
// ========================================
function initTestimonialsSlider() {
    const track = document.getElementById('testimonialsTrack');
    const dotsContainer = document.getElementById('sliderDots');
    const prevBtn = document.getElementById('prevSlide');
    const nextBtn = document.getElementById('nextSlide');

    if (!track) return;

    const cards = track.querySelectorAll('.testimonial-card');
    let currentSlide = 0;
    const totalSlides = cards.length;

    // Create dots
    if (dotsContainer) {
        for (let i = 0; i < totalSlides; i++) {
            const dot = document.createElement('div');
            dot.className = `slider-dot${i === 0 ? ' active' : ''}`;
            dot.addEventListener('click', () => goToSlide(i));
            dotsContainer.appendChild(dot);
        }
    }

    function goToSlide(index) {
        currentSlide = index;
        track.style.transform = `translateX(-${currentSlide * 100}%)`;

        document.querySelectorAll('.slider-dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === currentSlide);
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            goToSlide(currentSlide > 0 ? currentSlide - 1 : totalSlides - 1);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            goToSlide(currentSlide < totalSlides - 1 ? currentSlide + 1 : 0);
        });
    }

    // Auto-play
    let autoPlay = setInterval(() => {
        goToSlide(currentSlide < totalSlides - 1 ? currentSlide + 1 : 0);
    }, 5000);

    // Pause on hover
    const slider = document.querySelector('.testimonials-slider');
    if (slider) {
        slider.addEventListener('mouseenter', () => clearInterval(autoPlay));
        slider.addEventListener('mouseleave', () => {
            autoPlay = setInterval(() => {
                goToSlide(currentSlide < totalSlides - 1 ? currentSlide + 1 : 0);
            }, 5000);
        });
    }
}

// ========================================
// BOOKING SYSTEM
// ========================================
function initBooking() {
    initServiceSelection();
    initCalendar();
    initFormValidation();
    initStepNavigation();
    initConfirmation();
}

// Service Selection
function initServiceSelection() {
    const options = document.querySelectorAll('.service-option');
    const nextBtn = document.getElementById('toStep2');

    options.forEach(option => {
        option.addEventListener('click', () => {
            options.forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');

            state.selectedService = option.dataset.service;
            state.selectedPrice = parseInt(option.dataset.price);
            state.selectedDuration = parseInt(option.dataset.duration);

            if (nextBtn) nextBtn.disabled = false;
        });
    });
}

// Calendar
function initCalendar() {
    renderCalendar();

    document.getElementById('prevMonth')?.addEventListener('click', () => {
        state.currentMonth--;
        if (state.currentMonth < 0) {
            state.currentMonth = 11;
            state.currentYear--;
        }
        renderCalendar();
    });

    document.getElementById('nextMonth')?.addEventListener('click', () => {
        state.currentMonth++;
        if (state.currentMonth > 11) {
            state.currentMonth = 0;
            state.currentYear++;
        }
        renderCalendar();
    });
}

function renderCalendar() {
    const container = document.getElementById('calendarDays');
    const monthYear = document.getElementById('calendarMonthYear');
    if (!container || !monthYear) return;

    const months = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

    monthYear.textContent = `${months[state.currentMonth]} ${state.currentYear}`;

    const firstDay = new Date(state.currentYear, state.currentMonth, 1).getDay();
    const daysInMonth = new Date(state.currentYear, state.currentMonth + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    container.innerHTML = '';

    // Empty cells
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day empty';
        container.appendChild(empty);
    }

    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day';
        cell.textContent = day;

        const cellDate = new Date(state.currentYear, state.currentMonth, day);
        cellDate.setHours(0, 0, 0, 0);

        // Past dates
        if (cellDate < today) {
            cell.classList.add('past');
        }
        // Sundays closed
        else if (cellDate.getDay() === 0) {
            cell.classList.add('disabled');
            cell.title = 'Closed on Sundays';
        }
        // Today
        else if (cellDate.getTime() === today.getTime()) {
            cell.classList.add('today');
        }

        // Selected
        if (state.selectedDate) {
            const selDate = new Date(state.selectedDate);
            selDate.setHours(0, 0, 0, 0);
            if (cellDate.getTime() === selDate.getTime()) {
                cell.classList.add('selected');
            }
        }

        if (!cell.classList.contains('past') && !cell.classList.contains('disabled')) {
            cell.addEventListener('click', () => {
                document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
                cell.classList.add('selected');
                state.selectedDate = cellDate.toISOString().split('T')[0];
                renderTimeSlots();
                document.getElementById('toStep3') && (document.getElementById('toStep3').disabled = !state.selectedTime);
            });
        }

        container.appendChild(cell);
    }
}

function renderTimeSlots() {
    const container = document.getElementById('timeSlots');
    const hint = document.querySelector('.time-hint');
    if (!container) return;

    if (!state.selectedDate) {
        hint.textContent = 'Select a date to see available times';
        container.innerHTML = '';
        return;
    }

    const date = new Date(state.selectedDate);
    const day = date.getDay();
    hint.textContent = '';

    // Time slots: 9 AM - 8 PM (Mon-Fri), 9 AM - 6 PM (Sat)
    const endHour = day === 6 ? 18 : 20;
    const slots = [];

    for (let h = 9; h < endHour; h++) {
        for (let m = 0; m < 60; m += 30) {
            const hour = h > 12 ? h - 12 : h;
            const ampm = h >= 12 ? 'PM' : 'AM';
            const timeStr = `${hour}:${m === 0 ? '00' : m} ${ampm}`;
            const timeValue = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
            slots.push({ display: timeStr, value: timeValue });
        }
    }

    // Check booked slots
    const dateKey = state.selectedDate;
    const booked = state.bookedSlots[dateKey] || [];

    container.innerHTML = '';
    slots.forEach(slot => {
        const el = document.createElement('div');
        el.className = 'time-slot';
        el.textContent = slot.display;
        el.dataset.time = slot.value;

        const isBooked = booked.includes(slot.value);
        if (isBooked) {
            el.classList.add('booked');
        }

        if (state.selectedTime === slot.value) {
            el.classList.add('selected');
        }

        if (!isBooked) {
            el.addEventListener('click', () => {
                document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
                el.classList.add('selected');
                state.selectedTime = slot.value;
                document.getElementById('toStep3').disabled = false;
            });
        }

        container.appendChild(el);
    });
}

async function loadBookedSlots() {
    // Try loading from Supabase
    if (supabaseClient) {
        try {
            const { data, error } = await supabaseClient
                .from('appointments')
                .select('date, time')
                .eq('status', 'confirmed');

            if (data && !error) {
                state.bookedSlots = {};
                data.forEach(apt => {
                    if (!state.bookedSlots[apt.date]) {
                        state.bookedSlots[apt.date] = [];
                    }
                    state.bookedSlots[apt.date].push(apt.time);
                });

                if (state.selectedDate) {
                    renderTimeSlots();
                }
            }
        } catch (e) {
            console.warn('Failed to load from Supabase, using localStorage');
            loadBookedSlotsLocal();
        }
    } else {
        loadBookedSlotsLocal();
    }
}

function loadBookedSlotsLocal() {
    const local = localStorage.getItem('barberpro-bookings');
    if (local) {
        const bookings = JSON.parse(local);
        state.bookedSlots = {};
        bookings.forEach(apt => {
            if (apt.status === 'confirmed') {
                if (!state.bookedSlots[apt.date]) {
                    state.bookedSlots[apt.date] = [];
                }
                state.bookedSlots[apt.date].push(apt.time);
            }
        });

        if (state.selectedDate) {
            renderTimeSlots();
        }
    }
}

// Form Validation
function initFormValidation() {
    const nameInput = document.getElementById('clientName');
    const phoneInput = document.getElementById('clientPhone');
    const emailInput = document.getElementById('clientEmail');

    if (nameInput) {
        nameInput.addEventListener('blur', () => validateName());
        nameInput.addEventListener('input', () => {
            if (nameInput.classList.contains('error')) validateName();
        });
    }

    if (phoneInput) {
        phoneInput.addEventListener('blur', () => validatePhone());
        phoneInput.addEventListener('input', () => {
            if (phoneInput.classList.contains('error')) validatePhone();
        });
    }

    if (emailInput) {
        emailInput.addEventListener('blur', () => validateEmail());
        emailInput.addEventListener('input', () => {
            if (emailInput.classList.contains('error')) validateEmail();
        });
    }
}

function validateName() {
    const input = document.getElementById('clientName');
    const error = document.getElementById('nameError');
    if (!input) return true;

    if (!input.value.trim()) {
        input.classList.add('error');
        if (error) error.textContent = 'Please enter your full name';
        return false;
    }
    if (input.value.trim().length < 2) {
        input.classList.add('error');
        if (error) error.textContent = 'Name must be at least 2 characters';
        return false;
    }
    input.classList.remove('error');
    if (error) error.textContent = '';
    return true;
}

function validatePhone() {
    const input = document.getElementById('clientPhone');
    const error = document.getElementById('phoneError');
    if (!input) return true;

    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\./0-9]*$/;
    const cleaned = input.value.replace(/\s/g, '');

    if (!cleaned) {
        input.classList.add('error');
        if (error) error.textContent = 'Please enter your phone number';
        return false;
    }
    if (!phoneRegex.test(cleaned) || cleaned.length < 7) {
        input.classList.add('error');
        if (error) error.textContent = 'Please enter a valid phone number';
        return false;
    }
    input.classList.remove('error');
    if (error) error.textContent = '';
    return true;
}

function validateEmail() {
    const input = document.getElementById('clientEmail');
    const error = document.getElementById('emailError');
    if (!input) return true;
    if (!input.value.trim()) {
        input.classList.remove('error');
        if (error) error.textContent = '';
        return true; // Optional field
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(input.value.trim())) {
        input.classList.add('error');
        if (error) error.textContent = 'Please enter a valid email address';
        return false;
    }
    input.classList.remove('error');
    if (error) error.textContent = '';
    return true;
}

// Step Navigation
function initStepNavigation() {
    document.getElementById('toStep2')?.addEventListener('click', () => {
        if (state.selectedService) {
            goToStep(2);
        }
    });

    document.getElementById('toStep1Back')?.addEventListener('click', () => goToStep(1));

    document.getElementById('toStep3')?.addEventListener('click', () => {
        if (state.selectedDate && state.selectedTime) {
            goToStep(3);
        }
    });

    document.getElementById('toStep2Back')?.addEventListener('click', () => goToStep(2));

    document.getElementById('toStep4')?.addEventListener('click', () => {
        if (validateForm()) {
            showSummary();
            goToStep(4);
        }
    });

    document.getElementById('toStep3Back')?.addEventListener('click', () => goToStep(3));
}

function goToStep(step) {
    state.currentStep = step;

    // Update step indicators
    document.querySelectorAll('.step').forEach((el, i) => {
        el.classList.remove('active', 'completed');
        if (i + 1 === step) el.classList.add('active');
        else if (i + 1 < step) el.classList.add('completed');
    });

    document.querySelectorAll('.step-line').forEach((line, i) => {
        line.classList.toggle('active', i < step - 1);
    });

    // Show/hide content
    for (let i = 1; i <= 4; i++) {
        const content = document.getElementById(`step${i}Content`);
        if (content) {
            content.style.display = i === step ? 'block' : 'none';
        }
    }

    // Hide success message
    document.getElementById('bookingSuccess').style.display = 'none';

    // Refresh calendar if going to step 2
    if (step === 2) {
        renderCalendar();
        renderTimeSlots();
    }

    // Scroll to booking
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function validateForm() {
    const nameValid = validateName();
    const phoneValid = validatePhone();
    const emailValid = validateEmail();
    return nameValid && phoneValid && emailValid;
}

// Confirmation
function initConfirmation() {
    document.getElementById('confirmBooking')?.addEventListener('click', confirmBooking);
    document.getElementById('bookAnother')?.addEventListener('click', resetBooking);
}

function showSummary() {
    const container = document.getElementById('bookingSummary');
    if (!container) return;

    const name = document.getElementById('clientName').value;
    const phone = document.getElementById('clientPhone').value;
    const email = document.getElementById('clientEmail').value;
    const notes = document.getElementById('clientNotes').value;

    const dateObj = new Date(state.selectedDate + 'T00:00:00');
    const formattedDate = dateObj.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    // Format time
    const [h, m] = state.selectedTime.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour;
    const formattedTime = `${displayHour}:${m} ${ampm}`;

    container.innerHTML = `
        <div class="summary-row">
            <span class="summary-label"><i class="fas fa-concierge-bell"></i> Service</span>
            <span class="summary-value">${state.selectedService}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label"><i class="far fa-calendar"></i> Date</span>
            <span class="summary-value">${formattedDate}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label"><i class="far fa-clock"></i> Time</span>
            <span class="summary-value">${formattedTime}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label"><i class="fas fa-user"></i> Name</span>
            <span class="summary-value">${name}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label"><i class="fas fa-phone"></i> Phone</span>
            <span class="summary-value">${phone}</span>
        </div>
        ${email ? `<div class="summary-row">
            <span class="summary-label"><i class="fas fa-envelope"></i> Email</span>
            <span class="summary-value">${email}</span>
        </div>` : ''}
        ${notes ? `<div class="summary-row">
            <span class="summary-label"><i class="fas fa-sticky-note"></i> Notes</span>
            <span class="summary-value">${notes}</span>
        </div>` : ''}
        <div class="summary-row">
            <span class="summary-label"><i class="fas fa-hourglass-half"></i> Duration</span>
            <span class="summary-value">${state.selectedDuration} minutes</span>
        </div>
        <div class="summary-total">
            <span class="summary-label">Total</span>
            <span class="summary-value">$${state.selectedPrice}</span>
        </div>
    `;
}

async function confirmBooking() {
    const btn = document.getElementById('confirmBooking');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

    const bookingData = {
        id: generateBookingId(),
        name: document.getElementById('clientName').value.trim(),
        phone: document.getElementById('clientPhone').value.trim(),
        email: document.getElementById('clientEmail').value.trim(),
        service: state.selectedService,
        price: state.selectedPrice,
        duration: state.selectedDuration,
        date: state.selectedDate,
        time: state.selectedTime,
        notes: document.getElementById('clientNotes').value.trim(),
        status: 'confirmed',
        created_at: new Date().toISOString()
    };

    // Double-check for double booking
    const dateKey = bookingData.date;
    if (state.bookedSlots[dateKey] && state.bookedSlots[dateKey].includes(bookingData.time)) {
        showToast('This time slot has just been booked. Please choose another time.', 'error');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check-circle"></i> Confirm Booking';
        return;
    }

    try {
        // Save to Supabase
        if (supabaseClient) {
            const { error } = await supabaseClient
                .from('appointments')
                .insert([{
                    name: bookingData.name,
                    phone: bookingData.phone,
                    email: bookingData.email || null,
                    service: bookingData.service,
                    price: bookingData.price,
                    duration: bookingData.duration,
                    date: bookingData.date,
                    time: bookingData.time,
                    notes: bookingData.notes || null,
                    status: bookingData.status,
                    reference_id: bookingData.id
                }]);

            if (error) {
                console.warn('Supabase save failed, using localStorage:', error);
                saveToLocal(bookingData);
            }
        } else {
            saveToLocal(bookingData);
        }

        // Update booked slots
        if (!state.bookedSlots[dateKey]) state.bookedSlots[dateKey] = [];
        state.bookedSlots[dateKey].push(bookingData.time);

        showBookingSuccess(bookingData);
    } catch (e) {
        console.error('Booking error:', e);
        saveToLocal(bookingData);
        showBookingSuccess(bookingData);
    }

    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-check-circle"></i> Confirm Booking';
}

function saveToLocal(bookingData) {
    let bookings = JSON.parse(localStorage.getItem('barberpro-bookings') || '[]');
    bookings.push(bookingData);
    localStorage.setItem('barberpro-bookings', JSON.stringify(bookings));
}

function showBookingSuccess(bookingData) {
    document.querySelectorAll('.booking-step-content').forEach(el => {
        el.style.display = 'none';
    });

    const success = document.getElementById('bookingSuccess');
    success.style.display = 'block';

    document.getElementById('bookingRef').innerHTML = `<span>${bookingData.id}</span>`;

    // Update step indicators to all completed
    document.querySelectorAll('.step').forEach(el => el.classList.add('completed'));
    document.querySelectorAll('.step').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.step-line').forEach(el => el.classList.add('active'));

    showToast('Booking confirmed successfully!', 'success');
}

function resetBooking() {
    state.selectedService = null;
    state.selectedPrice = null;
    state.selectedDuration = null;
    state.selectedDate = null;
    state.selectedTime = null;

    document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
    document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));

    document.getElementById('clientName').value = '';
    document.getElementById('clientPhone').value = '';
    document.getElementById('clientEmail').value = '';
    document.getElementById('clientNotes').value = '';

    document.getElementById('toStep2').disabled = true;
    document.getElementById('toStep3').disabled = true;

    document.getElementById('bookingSuccess').style.display = 'none';

    goToStep(1);
}

function generateBookingId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = 'BP-';
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// ========================================
// TOAST NOTIFICATIONS
// ========================================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toastMessage');
    if (!toast || !msgEl) return;

    toast.className = `toast ${type}`;
    msgEl.textContent = message;

    const icon = toast.querySelector('i');
    if (icon) {
        icon.className = type === 'success' ? 'fas fa-check-circle' :
            type === 'error' ? 'fas fa-exclamation-circle' :
                'fas fa-info-circle';
    }

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// ========================================
// SERVICE CARD LINKS (pre-select service)
// ========================================
document.addEventListener('click', (e) => {
    const link = e.target.closest('.service-link');
    if (link) {
        const serviceName = link.dataset.serviceName;
        if (serviceName) {
            // Store preference
            sessionStorage.setItem('preferred-service', serviceName);
        }
    }
});

// Auto-select service if coming from service cards
window.addEventListener('load', () => {
    const preferred = sessionStorage.getItem('preferred-service');
    if (preferred) {
        const option = document.querySelector(`.service-option[data-service="${preferred}"]`);
        if (option) {
            setTimeout(() => {
                option.click();
                sessionStorage.removeItem('preferred-service');
            }, 2000);
        }
    }
});