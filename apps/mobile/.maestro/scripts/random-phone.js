// A throwaway Indian mobile number (10 digits, starts with 9) so a sign-up run never collides with
// a number registered by an earlier run or with the seeded demo users (+91 90000 0xxxx).
let digits = '9';
for (let i = 0; i < 9; i++) digits += Math.floor(Math.random() * 10);
output.phone = digits;
