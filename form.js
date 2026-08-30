/**
 * Shared Form Handling Script for 3-Step Contact Flow
 * Handles validation, Formspree / Fetch API transmission, loading feedback,
 * session storage persistence, and page redirection.
 */

// Storage keys
const STORAGE_KEY_STEP1 = 'contact_flow_step1';
const STORAGE_KEY_STEP2 = 'contact_flow_step2';
const STORAGE_KEY_STEP3 = 'contact_flow_step3';
const STORAGE_KEY_ALL = 'contact_flow_all_data';

/**
 * Get all accumulated form data from previous and current steps
 */
function getAllFormData() {
  try {
    const s1 = JSON.parse(sessionStorage.getItem(STORAGE_KEY_STEP1) || '{}');
    const s2 = JSON.parse(sessionStorage.getItem(STORAGE_KEY_STEP2) || '{}');
    const s3 = JSON.parse(sessionStorage.getItem(STORAGE_KEY_STEP3) || '{}');
    return { ...s1, ...s2, ...s3 };
  } catch (e) {
    return {};
  }
}

/**
 * Save data for a specific step
 */
function saveStepData(stepNumber, data) {
  try {
    const key = stepNumber === 1 ? STORAGE_KEY_STEP1 : stepNumber === 2 ? STORAGE_KEY_STEP2 : STORAGE_KEY_STEP3;
    sessionStorage.setItem(key, JSON.stringify(data));
    
    // Also save combined
    const all = getAllFormData();
    const updated = { ...all, ...data, lastUpdatedStep: stepNumber, timestamp: new Date().toISOString() };
    sessionStorage.setItem(STORAGE_KEY_ALL, JSON.stringify(updated));
  } catch (e) {
    console.warn('Session storage error:', e);
  }
}

/**
 * Populate existing values from sessionStorage into form inputs
 */
function populateSavedData(stepNumber, formElement) {
  try {
    const key = stepNumber === 1 ? STORAGE_KEY_STEP1 : stepNumber === 2 ? STORAGE_KEY_STEP2 : STORAGE_KEY_STEP3;
    const saved = JSON.parse(sessionStorage.getItem(key) || '{}');
    
    Object.keys(saved).forEach((name) => {
      const input = formElement.elements[name];
      if (!input) return;
      
      if (input.type === 'radio') {
        const matchingRadio = formElement.querySelector(`input[name="${name}"][value="${saved[name]}"]`);
        if (matchingRadio) {
          matchingRadio.checked = true;
          // Trigger style update
          updateRadioCards(formElement);
        }
      } else if (input.type === 'checkbox') {
        input.checked = Boolean(saved[name]);
      } else {
        input.value = saved[name];
      }
    });
  } catch (e) {
    console.warn('Error populating form data:', e);
  }
}

/**
 * Highlight active radio card wrappers
 */
function updateRadioCards(formElement) {
  const radioLabels = formElement.querySelectorAll('.radio-option-card');
  radioLabels.forEach((label) => {
    const radio = label.querySelector('input[type="radio"]');
    if (radio && radio.checked) {
      label.classList.add('selected');
    } else {
      label.classList.remove('selected');
    }
  });
}

/**
 * Display previous step summary (e.g. on step 2 and step 3)
 */
function renderPreviousSummary(containerId, currentStep) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const allData = getAllFormData();
  const items = [];

  if (currentStep >= 2 && (allData.fullName || allData.email)) {
    if (allData.fullName) items.push(`<div class="prev-summary-item"><strong>Name:</strong> ${escapeHtml(allData.fullName)}</div>`);
    if (allData.email) items.push(`<div class="prev-summary-item"><strong>Email:</strong> ${escapeHtml(allData.email)}</div>`);
  }

  if (currentStep >= 3 && (allData.phone || allData.company)) {
    if (allData.phone) items.push(`<div class="prev-summary-item"><strong>Phone:</strong> ${escapeHtml(allData.phone)}</div>`);
    if (allData.company) items.push(`<div class="prev-summary-item"><strong>Company:</strong> ${escapeHtml(allData.company)}</div>`);
  }

  if (items.length > 0) {
    container.innerHTML = `
      <div class="prev-summary-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
        <span>Previously collected details</span>
      </div>
      <div class="prev-summary-list">${items.join('')}</div>
    `;
    container.style.display = 'block';
  } else {
    container.style.display = 'none';
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Validate a form's fields
 */
function validateForm(formElement) {
  let isValid = true;
  const inputs = formElement.querySelectorAll('input[required], textarea[required], select[required]');

  inputs.forEach((input) => {
    const formGroup = input.closest('.form-group') || input.parentElement;
    let fieldValid = true;

    if (input.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      fieldValid = emailRegex.test(input.value.trim());
    } else if (input.type === 'checkbox') {
      fieldValid = input.checked;
    } else {
      fieldValid = input.value.trim().length > 0;
    }

    if (!fieldValid) {
      isValid = false;
      input.classList.add('is-invalid');
      if (formGroup) formGroup.classList.add('has-error');
    } else {
      input.classList.remove('is-invalid');
      if (formGroup) formGroup.classList.remove('has-error');
    }
  });

  return isValid;
}

/**
 * Attach form submit listener with Fetch API Formspree integration
 */
function initializeSequentialForm({ stepNumber, nextUrl, prevUrl }) {
  const formElement = document.getElementById(`step${stepNumber}Form`);
  if (!formElement) return;

  const submitBtn = formElement.querySelector('button[type="submit"]');
  const alertBox = document.getElementById('formAlert');

  // Populate any saved data
  populateSavedData(stepNumber, formElement);
  renderPreviousSummary('prevSummaryBox', stepNumber);

  // Setup radio options styling if present
  formElement.querySelectorAll('.radio-option-card input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', () => updateRadioCards(formElement));
  });
  updateRadioCards(formElement);

  // Clear validation errors on typing
  formElement.querySelectorAll('input, textarea, select').forEach((input) => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      const group = input.closest('.form-group');
      if (group) group.classList.remove('has-error');
      if (alertBox) alertBox.style.display = 'none';
    });
  });

  // Handle submit
  formElement.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (alertBox) {
      alertBox.style.display = 'none';
      alertBox.className = 'form-alert';
    }

    if (!validateForm(formElement)) {
      if (alertBox) {
        alertBox.textContent = 'Please fill in all required fields correctly.';
        alertBox.classList.add('alert-error');
        alertBox.style.display = 'block';
      }
      return;
    }

    // Extract form data
    const formData = new FormData(formElement);
    const stepData = {};
    formData.forEach((value, key) => {
      stepData[key] = value;
    });

    // Save step data to session
    saveStepData(stepNumber, stepData);

    // Prepare complete cumulative payload for email transmission
    const combinedData = {
      ...getAllFormData(),
      _subject: `Contact Form Submission - Step ${stepNumber} of 3`,
      submissionStep: `Step ${stepNumber} of 3`,
      stepTimestamp: new Date().toLocaleString(),
    };

    // Button loading state to prevent double clicks
    const originalBtnContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="btn-spinner"></span> Submitting...`;

    const endpoint = (window.FORM_CONFIG && window.FORM_CONFIG.EMAIL_ENDPOINT) || 'https://formspree.io/f/YOUR_FORMSPREE_ID';
    const isDemo = !endpoint || endpoint.includes('YOUR_FORMSPREE_ID');

    try {
      if (isDemo) {
        // Simulated network transmission for Demo mode
        console.log(`[Formspree Demo Mode] Transmitting Step ${stepNumber} data:`, combinedData);
        await new Promise((resolve) => setTimeout(resolve, 650));
      } else {
        // Live transmission using Fetch API
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(combinedData),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
      }

      // Success feedback
      if (alertBox) {
        alertBox.textContent = `Step ${stepNumber} sent successfully! Redirecting...`;
        alertBox.classList.add('alert-success');
        alertBox.style.display = 'block';
      }

      // Automatically redirect to next step
      setTimeout(() => {
        window.location.href = nextUrl;
      }, 400);

    } catch (err) {
      console.error('Submission failed:', err);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnContent;

      if (alertBox) {
        alertBox.textContent = `Failed to send data: ${err.message}. Please check your internet connection or Formspree ID.`;
        alertBox.classList.add('alert-error');
        alertBox.style.display = 'block';
      }
    }
  });
}

// Global helper for rendering thank you page
function renderThankYouPage() {
  const summaryBox = document.getElementById('finalSummaryList');
  const allData = getAllFormData();

  if (!summaryBox) return;

  const fieldLabels = {
    fullName: 'Full Name',
    email: 'Email Address',
    inquiryType: 'Inquiry Category',
    phone: 'Phone Number',
    company: 'Company / Organization',
    jobTitle: 'Job Title / Role',
    contactMethod: 'Preferred Contact Method',
    serviceRequired: 'Service Required',
    budgetRange: 'Budget Range',
    message: 'Detailed Message',
  };

  const rows = [];
  Object.keys(fieldLabels).forEach((key) => {
    if (allData[key]) {
      rows.push(`
        <div class="summary-row">
          <span class="summary-label">${fieldLabels[key]}</span>
          <span class="summary-val">${escapeHtml(allData[key])}</span>
        </div>
      `);
    }
  });

  if (rows.length > 0) {
    summaryBox.innerHTML = rows.join('');
  } else {
    summaryBox.innerHTML = `
      <div class="summary-row">
        <span class="summary-label">Status</span>
        <span class="summary-val">Direct Visit (No previous session data found)</span>
      </div>
    `;
  }

  // Clear data handler
  const resetBtn = document.getElementById('startOverBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      sessionStorage.removeItem(STORAGE_KEY_STEP1);
      sessionStorage.removeItem(STORAGE_KEY_STEP2);
      sessionStorage.removeItem(STORAGE_KEY_STEP3);
      sessionStorage.removeItem(STORAGE_KEY_ALL);
      window.location.href = 'index.html';
    });
  }
}
