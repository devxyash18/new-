import json
import re
from datetime import timedelta
from functools import wraps
from uuid import UUID

from django.contrib.auth.hashers import check_password, make_password
from django.db import transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .models import Account, Entry, Feedback, Person
from .sample import BILLS, COLORS, account_data, entry_data, person_data


def error(code, status=400):
    return JsonResponse({"error": code}, status=status)


def csrf_failure(request, reason=""):
    return error("session_changed", 403)


def json_body(request):
    data = json.loads(request.body)
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object")
    return data


def account_endpoint(method="POST", allow_locked=False):
    def decorate(view):
        @never_cache
        @require_http_methods([method])
        @wraps(view)
        def endpoint(request):
            if not request.user.is_authenticated:
                return error("sign_in_required", 401)
            data = {}
            if method == "POST":
                try:
                    data = json_body(request)
                except ValueError:
                    return error("invalid_input")
            with transaction.atomic():
                account = Account.objects.select_related("owner").filter(owner=request.user).first()
                if account is None:
                    return error("sign_in_required", 401)
                now = timezone.now()
                last_use = request.session.get("bank_last_use", now.timestamp())
                if account.locked or (account.pin_hash and now.timestamp() - last_use >= 15 * 60):
                    request.session["bank_locked"] = True
                locked = request.session.get("bank_locked", False)
                if locked and not allow_locked:
                    return error("locked", 423)
                if not locked:
                    request.session["bank_last_use"] = now.timestamp()
                return view(request, account, data)
        return endpoint
    return decorate


def session_state(request, account):
    locked = account.locked or request.session.get("bank_locked", False)
    result = {"authenticated": True, "locked": locked, "csrf": get_token(request)}
    if not locked:
        result.update(account_data(account))
    return JsonResponse(result)


@account_endpoint("GET", allow_locked=True)
def overview(request, account, data):
    return session_state(request, account)


def verify_pin(account, data, enroll=False):
    pin = data.get("pin")
    if not isinstance(pin, str) or not re.fullmatch(r"[0-9]{4}", pin):
        return error("invalid_pin")
    if not account.pin_hash:
        if not enroll or data.get("confirm_pin") != pin:
            return error("pin_mismatch")
        account.pin_hash = make_password(pin)
        account.save(update_fields=["pin_hash"])
        return None
    now = timezone.now()
    if account.blocked_until and account.blocked_until > now:
        return error("too_many_attempts", 429)
    if not check_password(pin, account.pin_hash):
        account.failed_attempts += 1
        blocked = account.failed_attempts >= 5
        if blocked:
            account.failed_attempts = 0
            account.blocked_until = now + timedelta(minutes=5)
            account.locked = True
        account.save(update_fields=["failed_attempts", "blocked_until", "locked"])
        return error("too_many_attempts" if blocked else "wrong_pin", 429 if blocked else 403)
    account.failed_attempts = 0
    account.blocked_until = None
    account.save(update_fields=["failed_attempts", "blocked_until"])
    return None


@account_endpoint()
def lock(request, account, data):
    if not account.pin_hash:
        problem = verify_pin(account, data, enroll=True)
        if problem:
            return problem
    request.session["bank_locked"] = True
    return JsonResponse({"locked": True})


@account_endpoint(allow_locked=True)
def unlock(request, account, data):
    problem = verify_pin(account, data)
    if problem:
        return problem
    account.locked = False
    account.save(update_fields=["locked"])
    request.session["bank_locked"] = False
    request.session["bank_last_use"] = timezone.now().timestamp()
    request.session.cycle_key()
    return JsonResponse({"locked": False, **account_data(account)})


@account_endpoint()
def save_person(request, account, data):
    name = data.get("name")
    handle = data.get("handle")
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60:
        return error("invalid_name")
    if not isinstance(handle, str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{1,38}@[a-zA-Z][a-zA-Z0-9.-]{1,22}", handle.strip()):
        return error("invalid_handle")
    handle = handle.strip().lower()
    if account.people.filter(handle=handle).exists():
        return error("person_exists", 409)
    person = Person.objects.create(account=account, name=name.strip(), handle=handle,
                                   color=COLORS[account.people.count() % len(COLORS)])
    return JsonResponse({"person": person_data(person)}, status=201)


@account_endpoint()
def payment(request, account, data):
    try:
        reference = UUID(str(data.get("request_id")))
    except ValueError:
        return error("invalid_input")
    amount = data.get("amount")
    kind = data.get("kind")
    if type(amount) is not int or not 100 <= amount <= 10_000_000:
        return error("invalid_amount")
    if not isinstance(kind, str):
        return error("invalid_input")
    detail = ""
    bill_period = ""
    if kind == "send":
        person_id = data.get("person_id")
        if type(person_id) is not int or not 0 < person_id < 2**63:
            return error("invalid_person")
        person = account.people.filter(pk=person_id).first()
        if person is None:
            return error("invalid_person")
        title, detail = person.name, person.handle
    elif kind in BILLS:
        title, billed_amount = BILLS[kind]
        if amount != billed_amount:
            return error("bill_changed")
        bill_period = timezone.localdate().strftime("%Y-%m")
    elif kind == "add":
        title = "Practice deposit"
    else:
        return error("invalid_input")

    signed_amount = amount if kind == "add" else -amount
    previous = account.entries.filter(reference=reference).first()
    if previous:
        if (previous.kind, previous.amount, previous.detail) != (kind, signed_amount, detail):
            return error("request_changed", 409)
        return JsonResponse({"receipt": entry_data(previous), **account_data(account)})
    if bill_period and account.entries.filter(kind=kind, bill_period=bill_period).exists():
        return error("bill_paid", 409)
    if bill_period and account.card_frozen:
        return error("card_frozen", 409)
    if account.balance + signed_amount < 0:
        return error("insufficient_funds")
    problem = verify_pin(account, data, enroll=True)
    if problem:
        return problem
    account.balance += signed_amount
    account.save(update_fields=["balance"])
    entry = Entry.objects.create(account=account, reference=reference, kind=kind, title=title,
                                 detail=detail, amount=signed_amount, bill_period=bill_period,
                                 created=timezone.now())
    return JsonResponse({"receipt": entry_data(entry), **account_data(account)}, status=201)


@account_endpoint()
def card(request, account, data):
    if type(data.get("frozen")) is not bool:
        return error("invalid_input")
    account.card_frozen = data["frozen"]
    account.save(update_fields=["card_frozen"])
    return JsonResponse({"card_frozen": account.card_frozen})


@account_endpoint()
def feedback(request, account, data):
    rating, comment = data.get("rating"), data.get("comment", "")
    if rating not in ("easy", "okay", "difficult") or not isinstance(comment, str) or len(comment) > 600:
        return error("invalid_input")
    Feedback.objects.create(rating=rating, comment=comment.strip())
    return JsonResponse({"saved": True}, status=201)
