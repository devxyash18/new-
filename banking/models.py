import uuid

from django.conf import settings
from django.db import models


class Account(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, on_delete=models.CASCADE, related_name="practice_account")
    balance = models.PositiveBigIntegerField(default=4_865_000)  # All amounts are integer paise.
    pin_hash = models.CharField(max_length=128, blank=True)
    failed_attempts = models.PositiveSmallIntegerField(default=0)
    blocked_until = models.DateTimeField(null=True)
    card_frozen = models.BooleanField(default=False)
    locked = models.BooleanField(default=False)
    last_active = models.DateTimeField(auto_now_add=True)


class Person(models.Model):
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="people")
    name = models.CharField(max_length=60)
    handle = models.CharField(max_length=64)
    color = models.CharField(max_length=16)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["account", "handle"], name="unique_saved_handle")]
        ordering = ["id"]


class Entry(models.Model):
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="entries")
    reference = models.UUIDField(default=uuid.uuid4)
    kind = models.CharField(max_length=16)
    title = models.CharField(max_length=80)
    detail = models.CharField(max_length=80, blank=True)
    amount = models.BigIntegerField()
    created = models.DateTimeField()
    bill_period = models.CharField(max_length=7, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["account", "reference"], name="unique_account_payment")]
        ordering = ["-created", "-id"]


class Feedback(models.Model):
    rating = models.CharField(max_length=12)
    comment = models.CharField(max_length=600, blank=True)
    created = models.DateTimeField(auto_now_add=True)
