from django.urls import path

from . import auth_views, views

urlpatterns = [
    path("session", auth_views.session),
    path("login", auth_views.sign_in),
    path("register", auth_views.register),
    path("logout", auth_views.sign_out),
    path("account", views.overview),
    path("people", views.save_person),
    path("payments", views.payment),
    path("lock", views.lock),
    path("unlock", views.unlock),
    path("card", views.card),
    path("feedback", views.feedback),
]
