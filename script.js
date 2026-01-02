/* ------------ Validation ------------ */
function validateForm(form) {
  let isValid = true;
  const inputs = form.querySelectorAll('input, select, textarea');

  inputs.forEach(input => {
    input.classList.remove('error');

    if (input.hasAttribute('required') && !input.value.trim()) {
      input.classList.add('error');
      isValid = false;
    }

    if (input.id === 'phone' && input.value.trim() && !/^[0-9]{10}$/.test(input.value)) {
      input.classList.add('error');
      isValid = false;
    }

    if (input.id === 'date' && input.value) {
      const selectedDate = new Date(input.value);
      const today = new Date();
      today.setHours(0,0,0,0);
      if (selectedDate < today) {
        input.classList.add('error');
        isValid = false;
      }
    }
  });

  return isValid;
}

/* ------------ Time helpers ------------ */
// Convert "08:00 AM" -> "08:00" (24-hour string) for backend
function convertTo24Hour(timeStr) {
  if (!timeStr) return "";
  const [time, meridian] = timeStr.split(" ");
  let [hour, minute] = time.split(":").map(Number);

  if (meridian === "PM" && hour !== 12) hour += 12;
  if (meridian === "AM" && hour === 12) hour = 0;

  const hh = hour.toString().padStart(2, "0");
  return `${hh}:${minute.toString().padStart(2, "0")}`;
}

// Convert "08:00" (24h) -> "08:00 AM" label for dropdown
function toAmPmLabel(time24) {
  const [hhStr, mmStr] = time24.split(":");
  let hh = parseInt(hhStr, 10);
  const mm = parseInt(mmStr, 10);

  const ampm = hh >= 12 ? "PM" : "AM";
  let hour12 = ((hh + 11) % 12) + 1;

  return (
    hour12.toString().padStart(2, "0") +
    ":" +
    mm.toString().padStart(2, "0") +
    " " +
    ampm
  );
}

/* ------------ Load available slots from backend ------------ */
async function loadAvailableSlots(dateStr) {
  const timeSelect = document.getElementById("time");
  if (!timeSelect) return;

  if (!dateStr) {
    timeSelect.innerHTML = '<option value="">Select a date first</option>';
    return;
  }

  timeSelect.innerHTML = '<option value="">Checking availability...</option>';

  try {
    const res = await fetch(`http://127.0.0.1:5000/available-slots?date=${dateStr}`);
    const data = await res.json();

    if (data.status !== "success") {
      console.error(data);
      timeSelect.innerHTML = '<option value="">Error loading slots</option>';
      return;
    }

    const slots = data.slots || [];

    if (slots.length === 0) {
      timeSelect.innerHTML = '<option value="">No slots available</option>';
      return;
    }

    timeSelect.innerHTML = '<option value="">Select a time</option>';

    slots.forEach(time24 => {
      const label = toAmPmLabel(time24);
      const opt = document.createElement("option");
      opt.value = label;
      opt.textContent = label;
      timeSelect.appendChild(opt);
    });

  } catch (err) {
    console.error(err);
    timeSelect.innerHTML = '<option value="">Server error</option>';
  }
}

/* ------------ Submit handler: validate + call backend ------------ */
async function handleFormSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const statusMsg = document.getElementById("status-msg");

  if (!validateForm(form)) {
    alert('Please fill in all required fields correctly.');
    if (statusMsg) {
      statusMsg.textContent = "Please correct the highlighted fields.";
      statusMsg.style.color = "#dc3545";
    }
    return;
  }

  const formData = new FormData(form);
  const data = Object.fromEntries(formData);

  const payload = {
    name: data.name,
    date: data.date,
    time: convertTo24Hour(data.time),
    reason: `
Service: ${data.service}
Phone: ${data.phone}
Address: ${data.address}
Notes: ${data.notes || "N/A"}
`.trim()
  };

  if (statusMsg) {
    statusMsg.textContent = "Booking your appointment...";
    statusMsg.style.color = "#0fa3d4";
  }

  try {
    const res = await fetch("http://127.0.0.1:5000/create-appointment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();

    if (result.status === "success") {
      if (statusMsg) {
        statusMsg.textContent = "✅ Appointment booked and added to Google Calendar!";
        statusMsg.style.color = "#198754";
      }
      alert("Appointment booked successfully! It has been added to the clinic's calendar.");
      form.reset();
      const timeSelect = document.getElementById("time");
      if (timeSelect) {
        timeSelect.innerHTML = '<option value="">Select a time</option>';
      }
    } else {
      if (statusMsg) {
        statusMsg.textContent = "❌ " + (result.message || "Slot not available.");
        statusMsg.style.color = "#dc3545";
      }
      alert("Slot not available or booking failed. Please try another time.");
    }

  } catch (err) {
    console.error(err);
    if (statusMsg) {
      statusMsg.textContent = "❌ Could not connect to booking server.";
      statusMsg.style.color = "#dc3545";
    }
    alert("Error connecting to server. Make sure backend (python app.py) is running.");
  }
}

/* Attach form handler */
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) bookingForm.addEventListener('submit', handleFormSubmit);

/* Load slots when date changes */
const dateInput = document.getElementById("date");
if (dateInput) {
  dateInput.addEventListener("change", (e) => {
    loadAvailableSlots(e.target.value);
  });
}

/* -------- Smooth scrolling for internal links -------- */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* -------- Mobile menu controller -------- */
(function () {
  const toggle = document.querySelector('.menu-toggle');
  const mobileMenu =
    document.getElementById('mobileMenu') ||
    document.querySelector('.mobile-menu') ||
    document.querySelector('.nav-menu');

  if (!toggle || !mobileMenu) return;

  const modeNavMenu =
    mobileMenu.classList.contains('nav-menu') ||
    mobileMenu.tagName.toLowerCase() === 'ul';

  toggle.setAttribute('aria-expanded', 'false');
  mobileMenu.setAttribute('aria-hidden', 'true');

  function openMenu() {
    if (modeNavMenu) mobileMenu.classList.add('show');
    else mobileMenu.classList.add('open');

    toggle.setAttribute('aria-expanded', 'true');
    mobileMenu.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
  }

  function closeMenu() {
    if (modeNavMenu) mobileMenu.classList.remove('show');
    else mobileMenu.classList.remove('open');

    toggle.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
  }

  toggle.addEventListener('click', function (e) {
    e.stopPropagation();
    const isOpen =
      (modeNavMenu && mobileMenu.classList.contains('show')) ||
      (!modeNavMenu && mobileMenu.classList.contains('open'));
    if (isOpen) closeMenu();
    else openMenu();
  });

  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => setTimeout(closeMenu, 40));
  });

  document.addEventListener('click', (e) => {
    const isOpen =
      (modeNavMenu && mobileMenu.classList.contains('show')) ||
      (!modeNavMenu && mobileMenu.classList.contains('open'));
    if (!isOpen) return;
    if (!mobileMenu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 900) {
      mobileMenu.classList.remove('show', 'open');
      mobileMenu.style.display = '';
      mobileMenu.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
    } else {
      mobileMenu.classList.remove('show', 'open');
      mobileMenu.setAttribute('aria-hidden', 'true');
    }
  }, { passive: true });
})();

/* -------- Scroll to top button -------- */
(function () {
  const btn = document.getElementById('scrollTopBtn');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 300) btn.classList.add('show');
    else btn.classList.remove('show');
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();
document.getElementById("bookingForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const data = {
    name: document.getElementById("name").value,
    phone: document.getElementById("phone").value,
    address: document.getElementById("address").value,
    service: document.getElementById("service").value,
    date: document.getElementById("date").value,
    time: document.getElementById("time").value,
    notes: document.getElementById("notes").value
  };

  try {
    const res = await fetch("http://localhost:5000/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const result = await res.json();
    document.getElementById("status-msg").innerText = result.message;
    this.reset();

  } catch (err) {
    document.getElementById("status-msg").innerText = "Booking failed. Try again.";
  }
});
