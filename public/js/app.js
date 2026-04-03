const packagesGrid = document.getElementById("packagesGrid");
const filterBtn = document.getElementById("filterBtn");
const searchInput = document.getElementById("searchInput");
const budgetInput = document.getElementById("budgetInput");
const durationInput = document.getElementById("durationInput");
const packageSelect = document.getElementById("packageId");
const bookingForm = document.getElementById("bookingForm");
const bookingMessage = document.getElementById("bookingMessage");

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");
const loggedInPanel = document.getElementById("loggedInPanel");
const currentUserName = document.getElementById("currentUserName");
const logoutBtn = document.getElementById("logoutBtn");

function getStoredUser() {
  const json = localStorage.getItem("tourismUser");
  return json ? JSON.parse(json) : null;
}

function setStoredUser(user) {
  if (!user) {
    localStorage.removeItem("tourismUser");
    return;
  }
  localStorage.setItem("tourismUser", JSON.stringify(user));
}

function renderAuthState() {
  const user = getStoredUser();
  if (user) {
    loggedInPanel.style.display = "flex";
    loggedInPanel.style.flexDirection = "column";
    currentUserName.textContent = `Logged in as ${user.name} (${user.email})`;
    registerForm.style.display = "none";
    loginForm.style.display = "none";
    bookingForm.querySelector("button").disabled = false;
  } else {
    loggedInPanel.style.display = "none";
    registerForm.style.display = "flex";
    loginForm.style.display = "flex";
    currentUserName.textContent = "";
    bookingForm.querySelector("button").disabled = true;
  }
}

async function loadPackages() {
  const search = searchInput.value.trim();
  const budget = budgetInput.value.trim();
  const duration = durationInput.value;

  const query = new URLSearchParams({ search, budget, duration });
  const response = await fetch(`/api/packages?${query.toString()}`);
  const data = await response.json();

  renderPackages(data);
  populateSelect(data);
}

function renderPackages(list) {
  if (!list.length) {
    packagesGrid.innerHTML = `<p>No packages found for the selected filters.</p>`;
    return;
  }

  packagesGrid.innerHTML = list.map((item) => `
    <article class="package-card">
      <img src="${item.image}" alt="${item.destination}" />
      <div class="package-content">
        <h3>${item.destination}</h3>
        <p>${item.description}</p>
        <div class="meta">
          <span>${item.location}</span>
          <span>${item.days} days</span>
        </div>
        <div class="meta">
          <strong>₹${item.price}</strong>
          <span>⭐ ${item.rating}</span>
        </div>
        <div class="tags">
          ${item.highlights.map((point) => `<span class="tag">${point}</span>`).join("")}
        </div>
      </div>
    </article>
  `).join("");
}

function populateSelect(list) {
  packageSelect.innerHTML = `<option value="">Select package</option>` +
    list.map((item) => `<option value="${item.id}">${item.destination} - ₹${item.price}</option>`).join("");
}

filterBtn.addEventListener("click", loadPackages);

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authMessage.textContent = "";

  const payload = {
    name: document.getElementById("registerName").value.trim(),
    email: document.getElementById("registerEmail").value.trim(),
    password: document.getElementById("registerPassword").value
  };

  if (!payload.name || !payload.email || !payload.password) {
    authMessage.textContent = "Please fill in all registration fields.";
    return;
  }

  const response = await fetch("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  authMessage.textContent = result.message;

  if (result.success) {
    registerForm.reset();
    renderAuthState();
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authMessage.textContent = "";

  const payload = {
    email: document.getElementById("loginEmail").value.trim(),
    password: document.getElementById("loginPassword").value
  };

  if (!payload.email || !payload.password) {
    authMessage.textContent = "Please enter email and password.";
    return;
  }

  const response = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  authMessage.textContent = result.message;

  if (result.success && result.user) {
    setStoredUser(result.user);
    renderAuthState();
    loginForm.reset();
  }
});

logoutBtn.addEventListener("click", () => {
  setStoredUser(null);
  renderAuthState();
  authMessage.textContent = "Logged out successfully.";
});

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = getStoredUser();

  if (!user) {
    bookingMessage.textContent = "Please login first to book a package.";
    return;
  }

  const payload = {
    name: document.getElementById("name").value.trim(),
    email: user.email,
    phone: document.getElementById("phone").value.trim(),
    travelers: document.getElementById("travelers").value.trim(),
    packageId: document.getElementById("packageId").value
  };

  if (!payload.name || !payload.email || !payload.phone || !payload.travelers || !payload.packageId) {
    bookingMessage.textContent = "All booking fields are required.";
    return;
  }

  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  bookingMessage.textContent = result.message;

  if (result.success) {
    bookingForm.reset();
  }
});

renderAuthState();
loadPackages();
