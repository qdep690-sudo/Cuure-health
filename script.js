/* ===============================
   CONFIG
================================ */
const API_BASE = "https://doctor-cuure-backend.onrender.com";

/* ===============================
   ELEMENT REFERENCES
================================ */
const bookingForm = document.getElementById("bookingForm");
const doctorSelect = document.getElementById("doctor");
const dateInput = document.getElementById("date");
const timeSelect = document.getElementById("time");
const statusMsg = document.getElementById("status-msg");

/* ===============================
   FORM VALIDATION
================================ */
function validateForm(form) {
  let isValid = true;
  const inputs = form.querySelectorAll("input, select, textarea");

  inputs.forEach(input => {
    input.classList.remove("error");

    if (input.hasAttribute("required") && !input.value.trim()) {
      input.classList.add("error");
      isValid = false;
    }

    if (
      input.id === "phone" &&
      input.value.trim() &&
      !/^[0-9]{10}$/.test(input.value)
    ) {
      input.classList.add("error");
      isValid = false;
    }

    if (input.id === "date" && input.value) {
      const selectedDate = new Date(input.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        input.classList.add("error");
        isValid = false;
      }
    }
  });

  return isValid;
}

/* ===============================
   TIME HELPERS
================================ */

// "08:00 AM" → "08:00"
function convertTo24Hour(timeStr) {
  if (!timeStr) return "";
  const [time, meridian] = timeStr.split(" ");
  let [hour, minute] = time.split(":").map(Number);

  if (meridian === "PM" && hour !== 12) hour += 12;
  if (meridian === "AM" && hour === 12) hour = 0;

  return `${hour.toString().padStart(2, "0")}:${minute
    .toString()
    .padStart(2, "0")}`;
}

// "08:00" → "08:00 AM"
function toAmPmLabel(time24) {
  const [hh, mm] = time24.split(":").map(Number);
  const ampm = hh >= 12 ? "PM" : "AM";
  const hour12 = ((hh + 11) % 12) + 1;
  return `${hour12.toString().padStart(2, "0")}:${mm
    .toString()
    .padStart(2, "0")} ${ampm}`;
}

/* ===============================
   SLOT LOADING (DOCTOR + DATE)
================================ */
dateInput.addEventListener("change", async () => {
  const doctor = doctorSelect.value;
  const date = dateInput.value;

  if (!doctor || !date) {
    timeSelect.innerHTML =
      '<option value="">Select doctor & date first</option>';
    return;
  }

  timeSelect.innerHTML = '<option value="">Loading slots...</option>';

  try {
    const res = await fetch(
      `${API_BASE}/available-slots?date=${date}&doctor=${doctor}`
    );

    if (!res.ok) throw new Error("Failed to fetch slots");

    const data = await res.json();

    timeSelect.innerHTML = '<option value="">Select a time</option>';

    if (!data.slots || data.slots.length === 0) {
      timeSelect.innerHTML =
        '<option value="">No slots available</option>';
      return;
    }

    data.slots.forEach(slot => {
      const option = document.createElement("option");
      option.value = slot;
      option.textContent = toAmPmLabel(slot);
      timeSelect.appendChild(option);
    });

  } catch (err) {
    console.error("Slot fetch error:", err);
    timeSelect.innerHTML =
      '<option value="">Server error</option>';
  }
});

/* ===============================
   RESET SLOTS WHEN DOCTOR CHANGES
================================ */
doctorSelect.addEventListener("change", () => {
  timeSelect.innerHTML =
    '<option value="">Select date first</option>';
});

/* ===============================
   FORM SUBMISSION
================================ */
bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!validateForm(bookingForm)) {
    statusMsg.textContent =
      "❌ Please correct the highlighted fields.";
    statusMsg.style.color = "#dc3545";
    return;
  }

  const formData = new FormData(bookingForm);
  const data = Object.fromEntries(formData);

  const payload = {
    name: data.name,
    phone: data.phone,
    address: data.address,
    doctor: data.doctor,
    service: data.service,
    date: data.date,
    time: convertTo24Hour(data.time),
    notes: data.notes || ""
  };

  statusMsg.textContent = "Booking your appointment...";
  statusMsg.style.color = "#0fa3d4";

  try {
    const res = await fetch(`${API_BASE}/create-appointment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await res.json();

    if (result.status === "success") {
      statusMsg.textContent =
        "✅ Appointment booked successfully!";
      statusMsg.style.color = "#198754";
      alert("Appointment booked successfully!");
      bookingForm.reset();
      timeSelect.innerHTML =
        '<option value="">Select a time</option>';
    } else {
      statusMsg.textContent =
        "❌ " + (result.error || "Slot not available.");
      statusMsg.style.color = "#dc3545";
    }

  } catch (err) {
    console.error("Booking error:", err);
    statusMsg.textContent =
      "❌ Could not connect to booking server.";
    statusMsg.style.color = "#dc3545";
  }
});

/* ===============================
   SCROLL TO TOP
================================ */
(function () {
  const btn = document.getElementById("scrollTopBtn");
  if (!btn) return;

  window.addEventListener("scroll", () => {
    btn.classList.toggle("show", window.scrollY > 300);
  });

  btn.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" })
  );
})();
/* ===============================
   HAMBURGER MENU (SAFE)
================================ */
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobileMenu");

  // STOP if elements don't exist
  if (!menuToggle || !mobileMenu) {
    console.warn("Hamburger elements not found");
    return;
  }

  menuToggle.addEventListener("click", () => {
    mobileMenu.classList.toggle("active");
    menuToggle.classList.toggle("active");
  });

  mobileMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mobileMenu.classList.remove("active");
      menuToggle.classList.remove("active");
    });
  });
});
  // const doctors = {
  //   shreyas: {
  //     name: "Dr. Shreyas",
  //     spec: "MBBS, MD – General Physician",
  //     exp: "8+ years experience",
  //     img: "images/doctor1.jpg"
  //   },
  //   rohith: {
  //     name: "Dr. Rohith",
  //     spec: "MBBS – General Physician",
  //     exp: "10+ years experience",
  //     img: "images/doctor2.jpg"
  //   }
  // };

  // function openDoctor(id) {
  //   const doc = doctors[id];
  //   document.getElementById("docImg").src = doc.img;
  //   document.getElementById("docName").innerText = doc.name;
  //   document.getElementById("docSpec").innerText = doc.spec;
  //   document.getElementById("docExp").innerText = doc.exp;

  //   document.getElementById("doctorModal").style.display = "block";
  // }

  // function closeDoctor() {
  //   document.getElementById("doctorModal").style.display = "none";
  // }

  // window.onclick = function(e) {
  //   const modal = document.getElementById("doctorModal");
  //   if (e.target === modal) {
  //     closeDoctor();
  //   }
  // };
  // Doctors Carousel
// const doctors = [
//   {
//     name: "Dr. Rohith Kumar",
//     post: "Resident Physician – Internal Medicine",
//     experience: "8+ Years",
//     regNo: "KMC/2016/45872",
//     qualification: "MBBS, MD (General Medicine)",
//     image: "images/doctor1.jpg"
//   },
//   {
//     name: "Dr. Ananya Rao",
//     post: "Consultant – Family Medicine",
//     experience: "6+ Years",
//     regNo: "MCI/2018/32411",
//     qualification: "MBBS, DNB",
//     image: "images/doctor2.jpg"
//   }
// ];

// let currentDoctor = 0;

// const doctorTrack = document.getElementById("doctorTrack");
// const doctorPrevBtn = document.getElementById("doctorPrevBtn");
// const doctorNextBtn = document.getElementById("doctorNextBtn");

// function renderDoctor(index) {
//   const d = doctors[index];

//   doctorTrack.innerHTML = `
//     <div class="testimonial-card active">
//         <div class="doctor-img">
//             <img src="${d.image}" alt="${d.name}">
//         </div>

//         <p class="testimonial-text">
//             <strong>${d.post}</strong><br><br>
//             Experience: ${d.experience}<br>
//             Registration No: ${d.regNo}
//         </p>

//         <div class="testimonial-author">
//             <strong>${d.name}</strong>
//             <span>${d.qualification}</span>
//         </div>
//     </div>
//   `;
// }

// function nextDoctor() {
//   currentDoctor = (currentDoctor + 1) % doctors.length;
//   renderDoctor(currentDoctor);
// }

// function prevDoctor() {
//   currentDoctor = (currentDoctor - 1 + doctors.length) % doctors.length;
//   renderDoctor(currentDoctor);
// }

// if (doctorNextBtn && doctorPrevBtn) {
//   doctorNextBtn.addEventListener("click", nextDoctor);
//   doctorPrevBtn.addEventListener("click", prevDoctor);

//   // Auto-slide doctors every 5 seconds
//   setInterval(nextDoctor, 5000);
// }

// // Initial render
// renderDoctor(currentDoctor);

/* ===============================
/* ===============================
   DOCTOR CAROUSEL LOGIC (SAFE)
================================ */

// document.addEventListener("DOMContentLoaded", () => {

//   const doctors = [
//     {
//       name: "Dr. Rohith K",
//       role: "Registered Medical Practitioner",
//       kmc: "183073",
//       exp: "2 Years",
//       img: "images/rohith.jpeg"
//     },
//     {
//       name: "Dr. Shreyas B",
//       role: "Registered Medical Practitioner",
//       kmc: "155488",
//       exp: "3 Years",
//       img: "images/rohith.png"
//     },
//     {
//       name: "Dr. Chandrashekar",
//       role: "Medicine Resident",
//       kmc: "50786",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//     {
//       name: "Dr. Soujanya",
//       role: "Registered Medical Practitioner",
//       kmc: "123457",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//     {
//       name: "Dr. Bharath",
//       role: "Registered Medical Practitioner",
//       kmc: "123456",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//      {
//       name: "Dr. Neha Naidu",
//       role: "Registered Medical Practitioner",
//       kmc: "123456",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//    {
//       name: "Dr. Anudeep",
//       role: "Medicine Resident",
//       kmc: "123459",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//        {
//       name: "Dr. Hemanth",
//       role: "Medicine Resident",
//       kmc: "123459",
//       exp: "1 Year",
//       img: "images/rohith.png"
//     },
//   ];

//   const grid = document.getElementById("doctorsGrid");
//   if (!grid) return;

//   grid.innerHTML = doctors.map(d => `
//     <div class="doctor-card">
//       <img src="${d.img}" alt="${d.name}" 
//            onerror="this.src='images/doctor.png'">
      
//       <div class="doctor-role">${d.role}</div>

//       <div class="doctor-info">
//         <div>KMC No: <strong>${d.kmc}</strong></div>
//         <div>Experience: <strong>${d.exp}</strong></div>
//       </div>

//       <div class="doctor-name">${d.name}</div>
//     </div>
//   `).join("");
// });


//   function nextDoctor() {
//     currentDoctor = (currentDoctor + 1) % doctors.length;
//     renderDoctor(currentDoctor);
//   }

//   function prevDoctor() {
//     currentDoctor =
//       (currentDoctor - 1 + doctors.length) % doctors.length;
//     renderDoctor(currentDoctor);
//   }

//   prev.addEventListener("click", prevDoctor);
//   next.addEventListener("click", nextDoctor);

//   /* Auto-slide every 4 seconds (smooth & readable) */
//   setInterval(nextDoctor, 4000);

//   /* Initial render */
//   renderDoctor(currentDoctor);


// document.addEventListener("visibilitychange", () => {
//   if (document.hidden) {
//     clearInterval(window.doctorInterval);
//   } else {
//     window.doctorInterval = setInterval(nextDoctor, 4000);
//   }
// });
document.addEventListener("DOMContentLoaded", () => {

  const doctors = [
    { name: "Dr. Rohith K", role: "Registered Medical Practitioner", kmc: "183073", exp: "2 Years", img: "images/image.png" },
    { name: "Dr. Shreyas B", role: "Registered Medical Practitioner", kmc: "155488", exp: "3 Years", img: "images/image.png" },
    { name: "Dr. Chandrashekar", role: "Registered Medical Practitioner", kmc: "50786", exp: "1 Year", img: "images/image.png" },
    { name: "Dr. Soujanya", role: "Registered Medical Practitioner", kmc: "123457", exp: "1 Year", img: "images/image.png" },
    { name: "Dr. Bharath", role: "Registered Medical Practitioner", kmc: "123456", exp: "1 Year", img: "images/image.png" },
    { name: "Dr. Neha Naidu", role: "Registered Medical Practitioner", kmc: "123456", exp: "1 Year", img: "images/image.png" },
    { name: "Dr. Anudeep", role: "Medicine Resident", kmc: "123459", exp: "1 Year", img: "images/image.png" },
    { name: "Dr. Hemanth", role: "Medicine Resident", kmc: "123459", exp: "1 Year", img: "images/image.png" },
  ];

  const track = document.getElementById("doctorsTrack");
  const prevBtn = document.getElementById("docPrev");
  const nextBtn = document.getElementById("docNext");

  const PER_PAGE = 3;
  let currentPage = 0;

  if (!track || !prevBtn || !nextBtn) return;

  // Split doctors into groups of 3
  const pages = [];
  for (let i = 0; i < doctors.length; i += PER_PAGE) {
    pages.push(doctors.slice(i, i + PER_PAGE));
  }

  // Render pages
  track.innerHTML = pages.map(page => `
    <div class="doctor-page">
      ${page.map(d => `
        <div class="doctor-card">
          <img src="${d.img}" onerror="this.src='images/doctor.png'">
          <div class="doctor-role">${d.role}</div>
          <div class="doctor-info">
            <div>KMC No: <strong>${d.kmc}</strong></div>
            <div>Experience: <strong>${d.exp}</strong></div>
          </div>
          <div class="doctor-name">${d.name}</div>
        </div>
      `).join("")}
    </div>
  `).join("");

  function updateSlider() {
    track.style.transform = `translateX(-${currentPage * 100}%)`;
    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage === pages.length - 1;
  }

  nextBtn.addEventListener("click", () => {
    if (currentPage < pages.length - 1) {
      currentPage++;
      updateSlider();
    }
  });

  prevBtn.addEventListener("click", () => {
    if (currentPage > 0) {
      currentPage--;
      updateSlider();
    }
  });

  updateSlider();
});

