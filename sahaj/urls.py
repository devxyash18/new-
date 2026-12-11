from django.conf import settings
from django.http import FileResponse, HttpResponse
from django.urls import include, path


def frontend(request):
    index = settings.FRONTEND_DIR / "index.html"
    if index.exists():
        return FileResponse(index.open("rb"), content_type="text/html")
    return HttpResponse("Build the interface with npm --prefix frontend run build, then reload.", status=503)


urlpatterns = [
    path("api/", include("banking.urls")),
    path("", frontend), path("login/", frontend), path("register/", frontend),
]
