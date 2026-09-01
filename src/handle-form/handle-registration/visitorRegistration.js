import httpClient from "https://cdn.jsdelivr.net/npm/axios@1.6.0/+esm";
import { showToast } from "../function/toascontainer.js";

/*
 ==========================================
 API CLIENT CONFIGURATION
 ==========================================
*/
//const API_URL = "api/visitor-registration";
const API_ORIGIN = window.location.protocol + "//" + window.location.hostname;
const API_URL =
  API_ORIGIN +
  "/UNP-Visitor-Monitoring/UNP_Visitor_Registration/src/backend/handle-registration/visitorRegistration.php";

export const apiClient = httpClient.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error);
    showToast("API request failed", "danger");
    return Promise.reject(error);
  },
);

// Register visitor button
document
  .getElementById("registerBtn")
  .addEventListener("click", registerVisitor);
/*
 ==========================================
 NAME VALIDATION SECTION
 ==========================================
*/
function validateNameField(value, fieldName) {
  const trimmed = value.trim().replace(/\s+/g, " ");

  if (fieldName === "Middle Name") {
    const middleRegex = /^[A-Za-z]\.?$/;

    if (!middleRegex.test(trimmed)) {
      showToast(
        "Middle Name must be a single initial (e.g. S or S.).",
        "warning",
      );
      return null;
    }

    return trimmed;
  }

  const nameRegex = /^[A-Za-z]+(?: [A-Za-z]+)*$/;

  if (!nameRegex.test(trimmed)) {
    showToast(`${fieldName} must contain letters only.`, "warning");
    return null;
  }

  const lettersOnly = trimmed.replace(/\s/g, "");

  if (lettersOnly.length < 2) {
    showToast(`${fieldName} must contain at least 2 letters.`, "warning");
    return null;
  }

  return trimmed;
}

function enforceLettersOnly(input) {
  input.addEventListener("input", () => {
    let value = input.value;

    if (input.id === "middle_name") {
      value = value.replace(/[^A-Za-z.]/g, "");
      const letter = (value.match(/[A-Za-z]/)?.[0] || "").toUpperCase();
      const dot = value.endsWith(".") ? "." : "";
      value = letter + dot;
    } else {
      value = value.replace(/[^A-Za-z\s]/g, "");
      value = value.replace(/\s{2,}/g, " ");
      value = value.replace(/^\s+/, "");
      value = value.replace(
        /(^|\s)([a-z])/g,
        (_, boundary, letter) => boundary + letter.toUpperCase(),
      );
    }

    input.value = value;
  });
}

//PHONE FORMATTING & VALIDATION
function formatPhoneNumber(e) {
  let digits = e.target.value.replace(/\D/g, "");

  // Remove country code or leading zero if present
  if (digits.startsWith("63")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);

  // Auto-replace or enforce that the number starts with '9'
  if (digits && digits[0] !== "9") {
    digits = "9" + digits.slice(1);
  }

  // Limit to 10 digits (the standard length after +63)
  digits = digits.slice(0, 10);

  // Apply the formatted value with +63 prefix
  e.target.value = digits ? "+63" + digits : "";
}

function validatePhoneNumber(e) {
  const phone = e.target.value.trim();

  if (phone === "") return true;

  const regex = /^\+639\d{9}$/;

  if (!regex.test(phone)) {
    showToast("Invalid phone number, always start with the 09.", "warning");
    e.target.focus();
    return false;
  }

  return true;
}

/*
 ==========================================
 CASCADING ADDRESS DROPDOWNS & PSGC API
 ==========================================
*/
const API = "https://psgc.gitlab.io/api";

// DOM ELEMENTS DECLARATIONS
let provinceTrigger,
  provinceLabel,
  provinceChevron,
  provinceMenu,
  provinceSearch,
  provinceList,
  provinceClearBtn,
  provinceTriggerContainer;
let municipalityTrigger,
  municipalityLabel,
  municipalityChevron,
  municipalityMenu,
  municipalitySearch,
  municipalityList,
  municipalityClearBtn,
  municipalityTriggerContainer,
  municipalityHelper;
let barangayTrigger,
  barangayLabel,
  barangayChevron,
  barangayMenu,
  barangaySearch,
  barangayList,
  barangayClearBtn,
  barangayTriggerContainer,
  barangayHelper;

let provinces = [];
let municipalities = [];
let barangays = [];

let selectedProvince = null;
let selectedMunicipality = null;
let selectedBarangay = null;

function closeAllMenus() {
  if (provinceMenu) provinceMenu.classList.add("hidden");
  if (provinceChevron) provinceChevron.classList.remove("rotate-90");

  if (municipalityMenu) municipalityMenu.classList.add("hidden");
  if (municipalityChevron) municipalityChevron.classList.remove("rotate-90");

  if (barangayMenu) barangayMenu.classList.add("hidden");
  if (barangayChevron) barangayChevron.classList.remove("rotate-90");
}

function getAcronym(name) {
  const stopwords = new Set(["del", "dela", "ng", "sa", "and"]);
  const words = name
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => !stopwords.has(w));
  return words.map((w) => w[0]).join("");
}

function truncateText(text, maxLength = 14) {
  if (text.length > maxLength) {
    return text.substring(0, maxLength) + "..";
  }
  return text;
}

// 1. PROVINCES LOGIC
async function loadProvinces() {
  try {
    const response = await fetch(`${API}/provinces`);
    provinces = await response.json();
    provinces.sort((a, b) => a.name.localeCompare(b.name));
    renderProvinces(provinces);
  } catch (error) {
    console.error("Provinces error:", error);
  }
}

function renderProvinces(data) {
  if (!provinceList) return;
  provinceList.innerHTML = "";
  if (data.length === 0) {
    provinceList.innerHTML = `<li class="px-4 py-3 text-sm text-slate-400 text-center">No provinces found</li>`;
    return;
  }

  data.forEach((province) => {
    const li = document.createElement("li");
    li.className =
      "px-4 py-3 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl cursor-pointer transition-colors font-medium";
    li.textContent = province.name;
    li.addEventListener("click", () => selectProvince(province));
    provinceList.appendChild(li);
  });
}

function selectProvince(province) {
  selectedProvince = province;
  provinceLabel.textContent = truncateText(province.name, 14);
  provinceLabel.className = "text-slate-900 font-semibold truncate text-base";
  provinceClearBtn.classList.remove("hidden");

  const hiddenProv = document.getElementById("selected-province");
  if (hiddenProv) hiddenProv.value = province.name;

  closeAllMenus();

  resetMunicipalities();
  enableMunicipalityState();
  loadMunicipalities(province.code);
}

function resetProvinces() {
  selectedProvince = null;
  provinceLabel.textContent = "Select province...";
  provinceLabel.className = "text-slate-500 font-normal truncate text-base";
  provinceClearBtn.classList.add("hidden");
  if (provinceSearch) provinceSearch.value = "";

  const hiddenProv = document.getElementById("selected-province");
  if (hiddenProv) hiddenProv.value = "";

  renderProvinces(provinces);
  resetMunicipalities();
}

// 2. MUNICIPALITIES LOGIC
async function loadMunicipalities(provinceCode) {
  if (!municipalityList) return;
  municipalityList.innerHTML = `<li class="px-4 py-3 text-sm text-slate-400 text-center">Loading municipalities...</li>`;
  try {
    const response = await fetch(
      `${API}/provinces/${provinceCode}/cities-municipalities`,
    );
    municipalities = await response.json();
    municipalities.sort((a, b) => a.name.localeCompare(b.name));
    renderMunicipalities(municipalities);
  } catch (error) {
    console.error("Municipality error:", error);
  }
}

function renderMunicipalities(data) {
  if (!municipalityList) return;
  municipalityList.innerHTML = "";
  if (data.length === 0) {
    municipalityList.innerHTML = `<li class="px-4 py-3 text-sm text-slate-400 text-center">No municipalities found</li>`;
    return;
  }

  data.forEach((muni) => {
    const li = document.createElement("li");
    li.className =
      "px-4 py-3 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl cursor-pointer transition-colors font-medium";
    li.textContent = muni.name;
    li.addEventListener("click", () => selectMunicipality(muni));
    municipalityList.appendChild(li);
  });
}

function selectMunicipality(muni) {
  selectedMunicipality = muni;
  municipalityLabel.textContent = truncateText(muni.name, 14);
  municipalityLabel.className =
    "text-slate-900 font-semibold truncate text-base";
  municipalityClearBtn.classList.remove("hidden");

  const hiddenMuni = document.getElementById("selected-municipality");
  if (hiddenMuni) hiddenMuni.value = muni.name;

  closeAllMenus();

  resetBarangays();
  enableBarangayState();
  loadBarangays(muni.code);
}

function resetMunicipalities() {
  selectedMunicipality = null;
  municipalities = [];
  municipalityLabel.textContent = "Select province first";
  municipalityLabel.className = "text-slate-400 font-normal truncate text-base";
  municipalityClearBtn.classList.add("hidden");
  if (municipalitySearch) municipalitySearch.value = "";
  if (municipalityList) municipalityList.innerHTML = "";

  const hiddenMuni = document.getElementById("selected-municipality");
  if (hiddenMuni) hiddenMuni.value = "";

  disableMunicipalityState();
  resetBarangays();
}

function enableMunicipalityState() {
  municipalityTrigger.removeAttribute("disabled");
  municipalityTrigger.classList.replace("cursor-not-allowed", "cursor-pointer");
  municipalityTriggerContainer.className =
    "w-full flex items-center justify-between rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-slate-700 shadow-xs transition-all";
  municipalityHelper.classList.add("hidden");

  // Fix: Update label text when municipality dropdown becomes enabled
  municipalityLabel.textContent = "Select municipality...";
  municipalityLabel.className = "text-slate-500 font-normal truncate text-base";
}

function disableMunicipalityState() {
  municipalityTrigger.setAttribute("disabled", "true");
  municipalityTrigger.classList.replace("cursor-pointer", "cursor-not-allowed");
  municipalityTriggerContainer.className =
    "w-full flex items-center justify-between rounded-xl border border-slate-200 bg-slate-100/80 text-slate-400 transition-all";
  municipalityHelper.classList.remove("hidden");
}

// 3. BARANGAYS LOGIC
async function loadBarangays(muniCode) {
  if (!barangayList) return;
  barangayList.innerHTML = `<li class="px-4 py-3 text-sm text-slate-400 text-center">Loading barangays...</li>`;
  try {
    const response = await fetch(
      `${API}/cities-municipalities/${muniCode}/barangays`,
    );
    barangays = await response.json();
    barangays.sort((a, b) => a.name.localeCompare(b.name));
    renderBarangays(barangays);
  } catch (error) {
    console.error("Barangay error:", error);
  }
}

function renderBarangays(data) {
  if (!barangayList) return;
  barangayList.innerHTML = "";
  if (data.length === 0) {
    barangayList.innerHTML = `<li class="px-4 py-3 text-sm text-slate-400 text-center">No barangays found</li>`;
    return;
  }

  data.forEach((brgy) => {
    const li = document.createElement("li");
    li.className =
      "px-4 py-3 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl cursor-pointer transition-colors font-medium";
    li.textContent = brgy.name;
    li.addEventListener("click", () => selectBarangay(brgy));
    barangayList.appendChild(li);
  });
}

function selectBarangay(brgy) {
  selectedBarangay = brgy;
  barangayLabel.textContent = truncateText(brgy.name, 14);
  barangayLabel.className = "text-slate-900 font-semibold truncate text-base";
  barangayClearBtn.classList.remove("hidden");

  const hiddenBrgy = document.getElementById("selected-barangay");
  if (hiddenBrgy) hiddenBrgy.value = brgy.name;

  closeAllMenus();
}

function resetBarangays() {
  selectedBarangay = null;
  barangays = [];
  barangayLabel.textContent = "Select municipality first";
  barangayLabel.className = "text-slate-400 font-normal truncate text-base";
  barangayClearBtn.classList.add("hidden");
  if (barangaySearch) barangaySearch.value = "";
  if (barangayList) barangayList.innerHTML = "";

  const hiddenBrgy = document.getElementById("selected-barangay");
  if (hiddenBrgy) hiddenBrgy.value = "";

  disableBarangayState();
}

function enableBarangayState() {
  barangayTrigger.removeAttribute("disabled");
  barangayTrigger.classList.replace("cursor-not-allowed", "cursor-pointer");
  barangayTriggerContainer.className =
    "w-full flex items-center justify-between rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-slate-700 shadow-xs transition-all";
  barangayHelper.classList.add("hidden");

  // Fix: Update label text when barangay dropdown becomes enabled
  barangayLabel.textContent = "Select barangay...";
  barangayLabel.className = "text-slate-500 font-normal truncate text-base";
}

function disableBarangayState() {
  barangayTrigger.setAttribute("disabled", "true");
  barangayTrigger.classList.replace("cursor-pointer", "cursor-not-allowed");
  barangayTriggerContainer.className =
    "w-full flex items-center justify-between rounded-xl border border-slate-200 bg-slate-100/80 text-slate-400 transition-all";
  barangayHelper.classList.remove("hidden");
}

/*
 ==========================================
 CLEAR REGISTRATION FORM
 ==========================================
*/
export function clearForm() {
  document.getElementById("last_name").value = "";
  document.getElementById("first_name").value = "";
  document.getElementById("middle_name").value = "";
  document.getElementById("phone_number").value = "";

  resetProvinces();
}

/*
 ==========================================
 VISITOR REGISTRATION FUNCTION
 ==========================================
*/
let isRegistering = false;

export async function registerVisitor() {
  if (isRegistering) return;

  isRegistering = true;
  const btnRegister = document.getElementById("registerBtn");
  const btnIdleHTML = btnRegister ? btnRegister.innerHTML : "";

  if (btnRegister) {
    btnRegister.disabled = true;
    btnRegister.textContent = "Registering...";
  }

  // Restores the button to its original label + icon and unlocks it
  const resetButton = () => {
    isRegistering = false;
    if (btnRegister) {
      btnRegister.disabled = false;
      btnRegister.innerHTML = btnIdleHTML;
      if (window.lucide?.createIcons) {
        window.lucide.createIcons();
      }
    }
  };

  let registrationSucceeded = false;

  try {
    const lastNameRaw = document.getElementById("last_name").value;
    const firstNameRaw = document.getElementById("first_name").value;
    const middleNameRaw = document.getElementById("middle_name").value;

    const lastName = validateNameField(lastNameRaw, "Last Name");
    const firstName = validateNameField(firstNameRaw, "First Name");

    let middleName = null;
    if (middleNameRaw.trim()) {
      middleName = validateNameField(middleNameRaw, "Middle Name");
    }

    const phoneNumber = document.getElementById("phone_number").value.trim();
    const province = document.getElementById("selected-province").value.trim();
    const municipality = document
      .getElementById("selected-municipality")
      .value.trim();
    const barangay = document.getElementById("selected-barangay").value.trim();

    if (
      !lastName ||
      !firstName ||
      !phoneNumber ||
      !province ||
      !municipality ||
      !barangay
    ) {
      showToast("Please fill all required fields.", "warning");
      return;
    }

    const phoneInput = document.getElementById("phone_number");
    if (!validatePhoneNumber({ target: phoneInput })) {
      return;
    }

    const response = await apiClient.post("", {
      action: "insert",
      lastName,
      firstName,
      middleName,
      phoneNumber,
      province,
      municipality,
      barangay,
    });

    const { status, message } = response.data;

    if (status === "success") {
      const fullName = middleName
        ? `${firstName} ${middleName} ${lastName}`
        : `${firstName} ${lastName}`;

      showToast(`${fullName} successfully registered!`, "success");
      clearForm();

      if (typeof loadTotalVisitors === "function") {
        loadTotalVisitors();
      }

      registrationSucceeded = true;
      if (btnRegister) {
        btnRegister.textContent = "Visitor Registered";
      }
      return;
    }

    if (status === "warning") {
      showToast(message, "warning");
      return;
    }

    showToast(message || "Registration failed.", "error");
  } catch (error) {
    console.error(error);

    let errorMessage = "Registration failed. Please try again.";

    if (error.response) {
      errorMessage =
        error.response.data?.message ||
        `Server error (${error.response.status}). Please try again.`;
    } else if (error.request) {
      errorMessage =
        "No response from the API. Check Apache, open this page through http://localhost:2000, and try again.";
    } else if (error.message) {
      errorMessage = "The registration request could not be created.";
    }

    showToast(errorMessage, "error");
  } finally {
    if (registrationSucceeded) {
      // Keep "Visitor Registered" visible for 2 seconds, then restore the button
      setTimeout(resetButton, 2000);
    } else {
      resetButton();
    }
  }
}

// * INITIALIZE
document.addEventListener("DOMContentLoaded", () => {
  // Name fields enforcement
  ["first_name", "last_name", "middle_name"].forEach((id) => {
    const input = document.getElementById(id);
    if (input) {
      enforceLettersOnly(input);
    }
  });

  // Phone number listeners
  const phoneInput = document.getElementById("phone_number");
  if (phoneInput) {
    phoneInput.addEventListener("input", formatPhoneNumber);
    phoneInput.addEventListener("blur", validatePhoneNumber);
  }

  // Assign DOM Elements
  provinceTrigger = document.getElementById("province-trigger");
  provinceLabel = document.getElementById("province-label");
  provinceChevron = document.getElementById("province-chevron");
  provinceMenu = document.getElementById("province-menu");
  provinceSearch = document.getElementById("province-search");
  provinceList = document.getElementById("province-list");
  provinceClearBtn = document.getElementById("province-clear-btn");
  provinceTriggerContainer = document.getElementById(
    "province-trigger-container",
  );

  municipalityTrigger = document.getElementById("municipality-trigger");
  municipalityLabel = document.getElementById("municipality-label");
  municipalityChevron = document.getElementById("municipality-chevron");
  municipalityMenu = document.getElementById("municipality-menu");
  municipalitySearch = document.getElementById("municipality-search");
  municipalityList = document.getElementById("municipality-list");
  municipalityClearBtn = document.getElementById("municipality-clear-btn");
  municipalityTriggerContainer = document.getElementById(
    "municipality-trigger-container",
  );
  municipalityHelper = document.getElementById("municipality-helper");

  barangayTrigger = document.getElementById("barangay-trigger");
  barangayLabel = document.getElementById("barangay-label");
  barangayChevron = document.getElementById("barangay-chevron");
  barangayMenu = document.getElementById("barangay-menu");
  barangaySearch = document.getElementById("barangay-search");
  barangayList = document.getElementById("barangay-list");
  barangayClearBtn = document.getElementById("barangay-clear-btn");
  barangayTriggerContainer = document.getElementById(
    "barangay-trigger-container",
  );
  barangayHelper = document.getElementById("barangay-helper");

  // Event Listeners for Dropdowns
  if (provinceTrigger) {
    provinceTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !provinceMenu.classList.contains("hidden");
      closeAllMenus();
      if (!isOpen) {
        provinceMenu.classList.remove("hidden");
        provinceChevron.classList.add("rotate-90");
        provinceSearch.focus();
      }
    });
  }

  if (municipalityTrigger) {
    municipalityTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (municipalityTrigger.hasAttribute("disabled")) return;
      const isOpen = !municipalityMenu.classList.contains("hidden");
      closeAllMenus();
      if (!isOpen) {
        municipalityMenu.classList.remove("hidden");
        municipalityChevron.classList.add("rotate-90");
        municipalitySearch.focus();
      }
    });
  }

  if (barangayTrigger) {
    barangayTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (barangayTrigger.hasAttribute("disabled")) return;
      const isOpen = !barangayMenu.classList.contains("hidden");
      closeAllMenus();
      if (!isOpen) {
        barangayMenu.classList.remove("hidden");
        barangayChevron.classList.add("rotate-90");
        barangaySearch.focus();
      }
    });
  }

  if (provinceSearch) {
    provinceSearch.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = provinces.filter((p) => {
        const name = p.name.toLowerCase();
        const acronym = getAcronym(p.name);
        return name.includes(query) || acronym.startsWith(query);
      });
      renderProvinces(filtered);
    });
  }

  if (municipalitySearch) {
    municipalitySearch.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = municipalities.filter((m) => {
        const name = m.name.toLowerCase();
        const acronym = getAcronym(m.name);
        return name.includes(query) || acronym.startsWith(query);
      });
      renderMunicipalities(filtered);
    });
  }

  if (barangaySearch) {
    barangaySearch.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = barangays.filter((b) => {
        const name = b.name.toLowerCase();
        const acronym = getAcronym(b.name);
        return name.includes(query) || acronym.startsWith(query);
      });
      renderBarangays(filtered);
    });
  }

  if (provinceClearBtn) {
    provinceClearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      resetProvinces();
    });
  }

  if (municipalityClearBtn) {
    municipalityClearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectedMunicipality = null;
      municipalityLabel.textContent = "Select municipality...";
      municipalityLabel.className =
        "text-slate-500 font-normal truncate text-base";
      municipalityClearBtn.classList.add("hidden");

      const hiddenMuni = document.getElementById("selected-municipality");
      if (hiddenMuni) hiddenMuni.value = "";

      resetBarangays();
      renderMunicipalities(municipalities);
    });
  }

  if (barangayClearBtn) {
    barangayClearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectedBarangay = null;
      barangayLabel.textContent = "Select barangay...";
      barangayLabel.className = "text-slate-500 font-normal truncate text-base";
      barangayClearBtn.classList.add("hidden");

      const hiddenBrgy = document.getElementById("selected-barangay");
      if (hiddenBrgy) hiddenBrgy.value = "";

      renderBarangays(barangays);
    });
  }

  document.addEventListener("click", () => {
    closeAllMenus();
  });

  if (provinceMenu)
    provinceMenu.addEventListener("click", (e) => e.stopPropagation());
  if (municipalityMenu)
    municipalityMenu.addEventListener("click", (e) => e.stopPropagation());
  if (barangayMenu)
    barangayMenu.addEventListener("click", (e) => e.stopPropagation());

  // INIT
  loadProvinces();
});