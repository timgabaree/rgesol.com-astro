(function () {
  const form = document.querySelector('.contact-form');

  if (!form) {
    return;
  }

  const topic = new URLSearchParams(location.search).get('topic');
  const subject = form.querySelector('#topic');
  const message = form.querySelector('#message');
  if (subject && message) {
    const aliases = new Map([
      ['service-launch','product-development'], ['technology-operating-model','operational-excellence'],
      ['vendor-spend-rationalization','it-vendor-optimization'], ['ai-data-automation-advisory','ai-automation'],
      ['program-recovery-execution-support','program-recovery']
    ]);
    const requested = aliases.get(topic) || topic;
    if (!subject.value && Array.from(subject.options).some(opt => opt.value === requested)) subject.value = requested;
    const label = form.querySelector('label[for="message"]');
    function updatePrompt() {
      const selection = document.querySelector('#selected-service');
      if (selection) {
        selection.hidden = !subject.value;
        selection.textContent = subject.value ? subject.selectedOptions[0].textContent : '';
      }
      const website = subject.value === 'websites';
      const kit = subject.value === 'kit';
      if (label) label.textContent = website ? 'Tell me about your website project (required)' : kit ? 'Your MSP kit question (required)' : 'What’s happening? (required)';
      message.placeholder = website ? 'Who are you trying to reach, what should visitors do and when would you like to launch?' :
        kit ? 'What would you like to know about the MSP kit? Please leave out payment and contract details.' :
        'What would you like to change? Is there a deadline coming up?';
    }
    subject.addEventListener('change', updatePrompt);
    updatePrompt();
  }

  const tokenField = form.querySelector('#csrf_token');
  const submitButton = form.querySelector('button[type="submit"]');
  const statusMessages = {
    missing: 'Please complete all required fields.',
    invalid: 'Please review the form and try again.',
    'invalid-email': 'Please enter a valid email address.',
    'security-error': 'Your form session could not be verified. Please reload this page and try again.',
    'rate-limited': 'Please wait a few minutes before submitting another message.',
    'send-error': 'The message could not be sent. Please email timgabaree@rgesol.com directly.',
    'test-success': 'Staging test passed. Your message was validated, but no email was sent or saved.',
  };

  function showStatus(message) {
    let status = document.querySelector('#contact-form-status');

    if (!status) {
      status = document.createElement('div');
      status.id = 'contact-form-status';
      status.className = 'contact-form-status';
      status.setAttribute('role', 'alert');
      form.parentElement?.insertBefore(status, form);
    }

    status.innerHTML = '';
    const paragraph = document.createElement('p');
    paragraph.className = 'contact-form-status-message';
    paragraph.textContent = message;
    status.appendChild(paragraph);
    form.setAttribute('aria-describedby', 'contact-form-status');
  }

  const requestedStatus = new URLSearchParams(window.location.search).get('status');

  if (requestedStatus && Object.hasOwn(statusMessages, requestedStatus)) {
    showStatus(statusMessages[requestedStatus]);
  }

  if (!tokenField || !submitButton) {
    return;
  }

  submitButton.disabled = true;
  form.setAttribute('aria-busy', 'true');

  fetch('/contact-token', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
    },
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error('Unable to initialize form security.');
      }

      return response.json();
    })
    .then((payload) => {
      if (typeof payload.csrf_token !== 'string' || !/^[a-f0-9]{64}$/.test(payload.csrf_token)) {
        throw new Error('Missing form security token.');
      }

      tokenField.value = payload.csrf_token;
      if (payload.test_mode === true && !requestedStatus) {
        showStatus('Staging test mode: submissions are validated, but no email is sent or saved.');
      }
      submitButton.disabled = false;
      form.removeAttribute('aria-busy');
    })
    .catch(() => {
      form.removeAttribute('aria-busy');
      showStatus(
        'The secure form is temporarily unavailable. Please email timgabaree@rgesol.com directly.',
      );
    });
})();
