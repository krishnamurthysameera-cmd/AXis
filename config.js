/**
 * Configuration for 3-Step Contact Form Flow
 * 
 * Instructions:
 * Replace 'YOUR_FORMSPREE_ID' with your actual Formspree form endpoint ID.
 * Example: if your endpoint is 'https://formspree.io/f/xyzabclk', set FORMSPREE_ID = 'xyzabclk'.
 * 
 * If FORMSPREE_ID is left as 'YOUR_FORMSPREE_ID', the form will automatically
 * run in Demo Mode: validating inputs, persisting step data in sessionStorage,
 * simulating email transmission, and redirecting cleanly across steps.
 */

const YOUR_FORMSPREE_ID = "mdeokjzz";

// Configurable endpoint (supports Formspree or any custom webhook/API endpoint)
const YOUR_EMAIL_ENDPOINT = `https://formspree.io/f/${YOUR_FORMSPREE_ID}`;

window.FORM_CONFIG = {
  FORMSPREE_ID: YOUR_FORMSPREE_ID,
  EMAIL_ENDPOINT: YOUR_EMAIL_ENDPOINT,
  IS_DEMO: false,
};
