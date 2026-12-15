"""
Only create operations are defined here.
URL prefix: /logic/views/create/<basename>/
"""

from rest_framework.response import Response
from accounts.common import BaseClass,BaseAdminClass
from repo.models import Repository,Tag
# from .serializer import RepositorySerializer
from logic.tasks import delete_tag
from accounts.models import User
from django.conf import settings
# ---------------------------------------------------------------------------
# Repository – Create
# ---------------------------------------------------------------------------

class MyRepository(BaseClass):
    """
    POST /logic/views/create/my-repository/
    """
    # TODO need to check before pushing
    def create(self, request):
        print("data: ",request.data)
        name = request.data.get("name")
        description = request.data.get("description", "")
        icon = request.FILES.get("icon")

        if not name or not name.strip():
            return Response({
                "RES": False,
                "msg": "Repository name must not be empty.",
                "data": ""
            })

        name = name.strip()
        name = f"{request.user.username}/{name.strip()}"

        if Repository.objects.filter(name=name,created_by=request.user).exists():
            return Response({
                "RES": False,"msg": f"A repository named '{name}' already exists.","data": ""})

        repo = Repository.objects.create(
            name=name,
            description=description,
            icon=icon,
            created_by=request.user
        )

        data = {
            "id": repo.id,
            "name": repo.name,
            "description": repo.description,
            # "icon": request.build_absolute_uri(repo.icon.url) if repo.icon else None,
            "icon": f"{settings.MEDIA_URL}{repo.icon.name}" if repo.icon else None,
            "tag_count": repo.tags.count(),
            "manifest_count": repo.manifests.count(),
            "created_at": repo.created_at,
            "updated_at": repo.updated_at,
            "markdown": repo.markdown
        }

        return Response({
            "RES": True,
            "msg": "Repository created.",
            "data": data
        })

   

class DeleteMyRepository(BaseClass):
    """
    POST /logic/views/create/delete-my-repository/
    """

    def create(self, request):
        print(request.data)
        return Response({"RES": True, "msg": "Deleted Repository."})

class DeleteMyTag(BaseClass):
    """
    POST /logic/views/create/delete-my-tag/
    """
    def create(self, request):
        print(request.data)
        tag_id=request.data.get("tag_id")
        tag=Tag.objects.get(pk=tag_id)
        manifest_id=tag.manifest.pk
        repo_id=tag.repository.pk
        delete_tag.delay(manifest_id,repo_id)
        tag.delete()
        return Response({"RES": True, "msg": "Deleted Tag"})


# CREATE USER
class CreateUser(BaseAdminClass):
    """
    /logic/views/create/user/
    POST:
    {
        "username": "rahul123",
        "email": "rahul@gmail.com",
        "name": "Rahul Sharma",
        "password": "SecurePassword123",
        "is_superuser": false
    }
    """

    def create(self, request):
        data = request.data

        username = data.get("username")
        email = data.get("email")
        name = data.get("name")
        password = data.get("password")
        is_superuser = data.get("is_superuser", False)

        if not username:
            return Response({"RES": False, "msg": "Username is required."})

        if not password:
            return Response({"RES": False, "msg": "Password is required."})

        if User.objects.filter(username=username).exists():
            return Response({"RES": False, "msg": "Username already exists."})

        try:
            User.objects.create_user(
                username=username,
                email=email,
                name=name,
                password=password,
                is_superuser=is_superuser
            )

            return Response({
                "RES": True,
                "msg": "User created successfully."
            })

        except Exception:
            return Response({
                "RES": False,
                "msg": "Unable to create user."
            })
# DELETE USER
class DeleteUser(BaseAdminClass):
    """
    /logic/views/create/user_delete/
    POST:
    { "user_id":"01a2695c-3283-761c-ba1a-3d8f46f566e5"}
    """

    def create(self, request):
        user_id = request.data.get("user_id")
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"RES":False,"msg": "User not found"})

        user.delete()
        return Response({"RES":True,"msg": "User deleted successfully"})