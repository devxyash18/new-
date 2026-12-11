from hashlib import sha256

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from .models import Account
from .sample import open_account
from .views import error, json_body, overview, session_state, verify_pin

User = get_user_model()


def legacy_account(request):
    account_id = request.session.get("account_id")
    if account_id:
        return Account.objects.filter(pk=account_id, owner__isnull=True).first()
    return None


def guest_state(request):
    previous = legacy_account(request)
    return JsonResponse({
        "authenticated": False, "csrf": get_token(request),
        "previous_account": {"has_pin": bool(previous.pin_hash)} if previous else None,
    })


@never_cache
@require_GET
def session(request):
    return overview(request) if request.user.is_authenticated else guest_state(request)


def username_from(data):
    raw = data.get("username")
    return User.normalize_username(raw.strip()).casefold() if isinstance(raw, str) else ""


def start_session(request, user, account):
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    account.last_active = timezone.now()
    account.save(update_fields=["last_active"])
    request.session["bank_last_use"] = account.last_active.timestamp()
    request.session["bank_locked"] = account.locked
    return session_state(request, account)


@never_cache
@require_POST
def sign_in(request):
    if request.user.is_authenticated:
        return error("already_signed_in", 409)
    try:
        data = json_body(request)
    except ValueError:
        return error("invalid_input")
    username, password = username_from(data), data.get("password")
    if not username or len(username) > 150 or not isinstance(password, str) or not 1 <= len(password) <= 128:
        return error("invalid_login", 401)
    attempts = "sahaj-login-" + sha256(username.encode()).hexdigest()
    if cache.get(attempts, 0) >= 5:
        return error("login_paused", 429)
    user = authenticate(request, username=username, password=password)
    if user is None:
        if cache.add(attempts, 1, timeout=300):
            return error("invalid_login", 401)
        try:
            count = cache.incr(attempts)
        except ValueError:  # The previous window expired between the two cache operations.
            cache.set(attempts, 1, timeout=300)
            count = 1
        return error("login_paused", 429) if count >= 5 else error("invalid_login", 401)
    cache.delete(attempts)
    with transaction.atomic():
        account = Account.objects.filter(owner=user).first() or open_account(user)
        return start_session(request, user, account)


@never_cache
@require_POST
def register(request):
    if request.user.is_authenticated:
        return error("already_signed_in", 409)
    try:
        data = json_body(request)
    except ValueError:
        return error("invalid_input")
    name, username, password = data.get("name"), username_from(data), data.get("password")
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60 or not name.strip().isprintable():
        return error("invalid_name")
    if not 1 <= len(username) <= 40 or not username.isprintable() or any(char.isspace() for char in username):
        return error("invalid_username")
    if not isinstance(password, str) or len(password) > 128:
        return error("invalid_password")
    try:
        validate_password(password)
    except ValidationError as exc:
        return error(exc.error_list[0].code)

    with transaction.atomic():
        if User.objects.filter(username=username).exists():
            return error("username_taken", 409)
        previous = None
        if data.get("keep_previous") is True:
            previous = legacy_account(request)
            if previous is None:
                return error("previous_unavailable", 409)
            if previous.pin_hash:
                problem = verify_pin(previous, data)
                if problem:
                    return problem
        first_name, _, last_name = " ".join(name.split()).partition(" ")
        user = User.objects.create_user(username, password=password, first_name=first_name, last_name=last_name)
        if previous:
            previous.owner = user
            previous.locked = False
            previous.save(update_fields=["owner", "locked"])
            request.session.pop("account_id", None)
            account = previous
        else:
            account = open_account(user)
        return start_session(request, user, account)


@never_cache
@require_POST
def sign_out(request):
    previous = legacy_account(request)
    logout(request)
    if previous:
        request.session["account_id"] = previous.pk
    return guest_state(request)
