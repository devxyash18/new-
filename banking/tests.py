from datetime import timedelta
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.test import Client, TestCase
from django.utils import timezone

from .models import Account, Feedback
from .sample import open_account


def credentials(username="asha27"):
    return {"name": "Asha Mehta", "username": username, "password": "Sunlit field at dawn"}


class PracticeBankTests(TestCase):
    def setUp(self):
        self.start = self.post("register", credentials()).json()
        self.account = Account.objects.get(owner__username="asha27")
        self.transfer = {
            "kind": "send", "amount": 25_000, "person_id": self.start["people"][0]["id"],
            "request_id": str(uuid4()), "pin": "7391", "confirm_pin": "7391",
        }

    def post(self, path, data):
        return self.client.post("/api/" + path, data, content_type="application/json")

    def test_payment_retries_return_the_same_receipt(self):
        first = self.post("payments", self.transfer)
        self.assertEqual(first.status_code, 201)
        repeat = self.post("payments", self.transfer)
        self.assertEqual(repeat.json()["receipt"], first.json()["receipt"])
        self.assertEqual(repeat.json()["balance"], self.start["balance"] - 25_000)
        self.assertEqual(len(repeat.json()["activity"]), len(self.start["activity"]) + 1)
        changed = self.post("payments", {**self.transfer, "amount": 35_000})
        self.assertEqual(changed.json()["error"], "request_changed")

    def test_invalid_payments_leave_the_balance_untouched(self):
        for fields, code in [
            ({"amount": -200}, "invalid_amount"), ({"amount": 250.25}, "invalid_amount"),
            ({"amount": self.start["balance"] + 1}, "insufficient_funds"),
            ({"confirm_pin": "4321"}, "pin_mismatch"),
        ]:
            with self.subTest(fields=fields):
                self.assertEqual(self.post("payments", {**self.transfer, **fields}).json()["error"], code)
        self.account.refresh_from_db()
        self.assertEqual(self.account.balance, self.start["balance"])
        self.assertFalse(self.account.pin_hash)

    def test_frozen_card_and_settled_bill(self):
        bill = {**self.transfer, "kind": "electricity", "amount": self.start["bills"][0]["amount"]}
        self.post("card", {"frozen": True})
        self.assertEqual(self.post("payments", bill).json()["error"], "card_frozen")
        self.post("card", {"frozen": False})
        self.assertEqual(self.post("payments", bill).status_code, 201)
        self.assertEqual(self.post("payments", bill).status_code, 200)
        second = self.post("payments", {**bill, "request_id": str(uuid4())})
        self.assertEqual(second.json()["error"], "bill_paid")
        self.assertTrue(self.client.get("/api/account").json()["bills"][0]["paid"])

    def test_browser_accounts_and_people_are_independent(self):
        other = Client()
        separate = other.post("/api/register", credentials("ravi27"), content_type="application/json").json()
        self.assertNotEqual(separate["people"][0]["id"], self.transfer["person_id"])
        self.assertEqual(self.post("payments", {**self.transfer, "person_id": separate["people"][0]["id"]}).json()["error"], "invalid_person")
        self.post("people", {"name": "Neha", "handle": "neha@practice"})
        self.post("payments", {**self.transfer, "kind": "add"})
        self.assertEqual(other.get("/api/account").json()["balance"], self.start["balance"])
        self.assertEqual(len(other.get("/api/account").json()["people"]), 3)
        self.assertEqual(self.client.get("/api/account").json()["balance"], self.start["balance"] + 25_000)
        self.assertEqual(self.post("people", {"name": "Neha", "handle": "NEHA@practice"}).json()["error"], "person_exists")

    def test_csrf_token_required_for_changes(self):
        client = Client(enforce_csrf_checks=True)
        guest = client.get("/api/session").json()
        self.assertEqual(client.post("/api/login", credentials(), content_type="application/json").status_code, 403)
        state = client.post("/api/login", credentials(), content_type="application/json", HTTP_X_CSRFTOKEN=guest["csrf"]).json()
        route = "/api/card"
        self.assertEqual(client.post(route, {"frozen": True}, content_type="application/json").status_code, 403)
        self.assertEqual(client.post(route, {"frozen": True}, content_type="application/json", HTTP_X_CSRFTOKEN=state["csrf"]).status_code, 200)

    def test_lock_hides_data_until_the_correct_pin(self):
        self.post("lock", {"pin": "7391", "confirm_pin": "7391"})
        self.account.refresh_from_db()
        self.assertNotEqual(self.account.pin_hash, "7391")
        self.assertEqual(set(self.client.get("/api/account").json()), {"authenticated", "locked", "csrf"})
        self.assertEqual(self.post("payments", self.transfer).status_code, 423)
        self.assertEqual(self.post("unlock", {"pin": "0011"}).json()["error"], "wrong_pin")
        self.assertFalse(self.post("unlock", {"pin": "7391"}).json()["locked"])
        session = self.client.session
        session["bank_last_use"] = (timezone.now() - timedelta(minutes=16)).timestamp()
        session.save()
        self.assertTrue(self.client.get("/api/account").json()["locked"])

    def test_pin_retries_pause_and_recover(self):
        self.post("payments", self.transfer)
        for _ in range(5):
            response = self.post("payments", {**self.transfer, "pin": "0000", "request_id": str(uuid4())})
        self.assertEqual(response.status_code, 429)
        self.assertTrue(self.client.get("/api/account").json()["locked"])
        self.assertEqual(self.post("unlock", {"pin": "7391"}).status_code, 429)
        Account.objects.filter(pk=self.account.pk).update(blocked_until=timezone.now()-timedelta(seconds=1))
        self.assertEqual(self.post("unlock", {"pin": "7391"}).status_code, 200)
        self.account.refresh_from_db()
        self.assertEqual(self.account.balance, self.start["balance"] - 25_000)

    def test_usability_feedback_persists_separately_from_account_activity(self):
        self.assertEqual(self.post("feedback", {"rating": "difficult", "comment": "Test feedback"}).status_code, 201)
        self.assertEqual(Feedback.objects.get().rating, "difficult")
        self.assertEqual(len(self.client.get("/api/account").json()["activity"]), len(self.start["activity"]))


class SignInTests(TestCase):
    def post(self, path, data, client=None):
        return (client or self.client).post("/api/" + path, data, content_type="application/json")

    def test_signed_out_visitors_get_the_sign_in_state_only(self):
        guest = self.client.get("/api/session").json()
        self.assertFalse(guest["authenticated"])
        self.assertNotIn("balance", guest)
        self.assertEqual(self.client.get("/api/account").status_code, 401)
        for path in ("people", "payments", "card", "feedback", "lock", "unlock"):
            with self.subTest(path=path):
                self.assertEqual(self.post(path, {}).status_code, 401)
        self.assertFalse(Account.objects.exists())

    def test_account_follows_the_login_across_browsers_and_logout(self):
        first = self.post("register", credentials()).json()
        self.assertEqual(first["name"], "Asha Mehta")
        self.post("people", {"name": "Neha", "handle": "neha@practice"})
        old_cookie = self.client.cookies["sessionid"].value
        self.assertFalse(self.post("logout", {}).json()["authenticated"])
        other = Client()
        other.cookies["sessionid"] = old_cookie
        self.assertEqual(other.get("/api/account").status_code, 401)
        self.assertEqual(self.post("login", {**credentials(), "password": "incorrect"}, other).status_code, 401)
        again = self.post("login", {**credentials(), "username": "  ASHA27  "}, other).json()
        self.assertEqual(again["activity"], first["activity"])
        self.assertIn("Neha", [p["name"] for p in again["people"]])
        self.assertEqual(self.client.get("/api/account").status_code, 401)

    def test_lock_is_specific_to_the_signed_in_session(self):
        self.post("register", credentials())
        second = Client()
        self.post("login", credentials(), second)
        self.post("lock", {"pin": "7391", "confirm_pin": "7391"})
        self.assertTrue(self.client.get("/api/session").json()["locked"])
        self.assertFalse(second.get("/api/session").json()["locked"])
        self.post("logout", {}, second)
        self.assertTrue(self.client.get("/api/session").json()["locked"])

    def test_registration_validates_credentials_and_username_uniqueness(self):
        invalid = self.post("register", {**credentials(), "password": "abc"})
        self.assertEqual(invalid.json()["error"], "password_too_short")
        self.assertFalse(Account.objects.exists())
        self.post("register", credentials())
        duplicate = self.post("register", {**credentials(), "username": "ASHA27"}, Client())
        self.assertEqual(duplicate.json()["error"], "username_taken")
        self.assertEqual(Account.objects.count(), 1)

    def test_old_browser_can_attach_its_activity_with_its_existing_pin(self):
        previous = open_account(None)
        previous.balance = 123_440
        previous.pin_hash = make_password("7391")
        previous.save()
        old_session = self.client.session
        old_session["account_id"] = previous.pk
        old_session.save()
        guest = self.client.get("/api/session").json()
        self.assertEqual(guest["previous_account"], {"has_pin": True})
        self.assertNotIn("activity", guest)
        claim = {**credentials(), "keep_previous": True, "pin": "1111"}
        self.assertEqual(self.post("register", claim).json()["error"], "wrong_pin")
        self.assertFalse(get_user_model().objects.exists())
        retained = self.post("register", {**claim, "pin": "7391"}).json()
        self.assertEqual(retained["balance"], 123_440)
        self.assertTrue(retained["has_pin"])
        self.assertEqual(Account.objects.get(owner__username="asha27").pk, previous.pk)
        self.assertEqual(Account.objects.count(), 1)

    def test_repeated_incorrect_passwords_pause_sign_in(self):
        info = credentials("throttle-check")
        self.post("register", info)
        self.post("logout", {})
        for _ in range(5):
            last = self.post("login", {**info, "password": "incorrect"})
        self.assertEqual(last.status_code, 429)
        self.assertEqual(self.post("login", info).json()["error"], "login_paused")
