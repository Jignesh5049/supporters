// Asks the local OTP helper (scripts/otp-server.mjs) for the newest sign-up code sent to a phone.
// The helper matches on the last 4 digits, because the API log masks the rest.
const port = typeof OTP_HELPER_PORT === 'undefined' ? '8099' : OTP_HELPER_PORT;
const last4 = String(PHONE).slice(-4);
const response = http.get('http://127.0.0.1:' + port + '/otp?last4=' + last4);
if (!response.ok) {
  throw new Error('OTP helper answered ' + response.status + ': ' + response.body);
}
output.otp = String(response.body).trim();
