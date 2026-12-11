# Sahaj Bank

A mobile banking practice app for people who want a simpler way to check a balance, pay someone and find the receipt. React renders the interface. Django authenticates each account holder, and SQLite stores the balance and activity for their login.

## Run locally

Use Python 3.10 or newer and Node.js 20.19 or newer. From the project root, run the following commands.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --prefix frontend
npm --prefix frontend run build
python manage.py migrate
python manage.py runserver
```

Open the [sign-in page](http://127.0.0.1:8000/login/). For live React edits, keep Django running on port 8000 and run `npm --prefix frontend run dev` in a second terminal. Vite prints its local URL and forwards API calls to Django.

## Create a login

Choose **Create an account** and enter a display name, username and password. New accounts start with ₹48,650 in sample money. Use **Sign out** when you finish, then use the same username and password on your next visit. The dashboard, receipts and payments require a signed-in account.

If you used the earlier version in this browser, registration offers to keep its balance, saved people and activity. Enter its existing practice PIN if you set one.

## Try a payment

1. Open **Send money**, choose Ravi and enter ₹250.
2. Select **Review details**. Check the person, payment ID and amount. **Edit** returns to the details.
3. Choose a four-digit practice PIN on your first payment. Confirm to see a receipt and an updated balance.
4. Open **Activity** to find the receipt again. Sign in with the same login in another browser to return to that account.

The app also supports adding sample money, saving people, paying monthly sample bills, freezing the bill-payment card, hiding the overview balance, larger text, and English and Hindi controls. Help centre includes task instructions, a safety guide and anonymous feedback.

## Account security

Django validates payments in integer paise, checks the PIN on the server and commits the balance and receipt in one database transaction. Each payment carries a unique reference so retrying a submission returns its original receipt. Changes require a CSRF token and a session cookie.

The practice PIN is hashed. After five incorrect attempts the account locks for five minutes. Once a PIN is set, a 15-minute gap between account requests also locks the account. The app connects only to its own sample ledger.

## Case study and checks

The session guide includes interview prompts, design hypotheses, observation tasks and an iteration record. Participant testing requires someone to try the prototype. [Usability session guide](docs/usability-session.md)

The low-fidelity transfer wireframe runs as a standalone file or from the Django server after building the frontend. [Wireframe file](frontend/public/wireframe.html) · [Open on the local server](http://127.0.0.1:8000/static/wireframe.html)

Run the backend checks with `python manage.py test`. These cover payment retries, insufficient funds, card and bill state, session isolation, CSRF, PIN locking and feedback storage.
