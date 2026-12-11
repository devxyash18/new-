from datetime import timedelta

from django.utils import timezone

from .models import Account, Entry, Person

BILLS = {
    "electricity": ("Electricity bill", 124_000),
    "water": ("Water bill", 36_000),
    "mobile": ("Mobile recharge", 29_900),
}
COLORS = ("peach", "lilac", "sage", "blue")


def open_account(owner):
    account = Account.objects.create(owner=owner)
    Person.objects.bulk_create([
        Person(account=account, name=name, handle=handle, color=color)
        for (name, handle), color in zip([
            ("Ravi Kumar", "ravi@practice"), ("Meera Shah", "meera@practice"),
            ("Arjun Patel", "arjun@practice"),
        ], COLORS)
    ])
    now = timezone.now()
    samples = [
        ("shop", "Fresh Basket", "", -85_000, timedelta(minutes=42)),
        ("salary", "Salary credit", "", 3_200_000, timedelta(days=1, minutes=20)),
        ("send", "Ravi Kumar", "ravi@practice", -150_000, timedelta(days=2)),
        ("electricity", "Electricity bill", "", -124_000, timedelta(days=3)),
        ("receive", "Meera Shah", "meera@practice", 75_000, timedelta(days=4)),
        ("shop", "Village Market", "", -32_000, timedelta(days=6)),
    ]
    Entry.objects.bulk_create([
        Entry(account=account, kind=kind, title=title, detail=detail, amount=amount, created=now-age)
        for kind, title, detail, amount, age in samples
    ])
    return account


def entry_data(entry):
    return {
        "id": str(entry.reference), "kind": entry.kind, "title": entry.title,
        "detail": entry.detail, "amount": entry.amount, "created": entry.created.isoformat(),
    }


def person_data(person):
    return {"id": person.pk, "name": person.name, "handle": person.handle, "color": person.color}


def account_data(account):
    paid = set(account.entries.filter(bill_period=timezone.localdate().strftime("%Y-%m")).values_list("kind", flat=True))
    return {
        "name": account.owner.get_full_name() or account.owner.get_username(),
        "balance": account.balance, "has_pin": bool(account.pin_hash), "card_frozen": account.card_frozen,
        "people": [person_data(person) for person in account.people.all()],
        "activity": [entry_data(entry) for entry in account.entries.all()],
        "bills": [{"id": key, "amount": value[1], "paid": key in paid} for key, value in BILLS.items()],
    }
