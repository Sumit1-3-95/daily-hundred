-- Optional: sign in to your EXISTING account with your phone number instead of email.
-- Put your 10-digit mobile number below (keep the 91 in front), run once in Supabase → SQL Editor.
-- Your PIN stays the same. After this, sign in with phone + PIN.
update auth.users
set email = '91XXXXXXXXXX@phone.daily100.app'     -- ← your number here, e.g. 919876543210@phone.daily100.app
where email = 'sumit.sharma.na08@gmail.com';
