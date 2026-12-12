"""
Only create operations are defined here.
URL prefix: /logic/views/create/<basename>/
"""

from rest_framework.response import Response
from accounts.common import BaseClass
from repo.models import Repository
from .serializer import RepositorySerializer , UserSerializer
from accounts.models import User
# from .serializers import UserSerializer


# ---------------------------------------------------------------------------
# Repository – Create
# ---------------------------------------------------------------------------

class MyRepository(BaseClass):
    """
    POST /logic/views/create/my-repository/
    """

    def create(self, request):
        name = request.data.get("name")
        description = request.data.get("description", "")
        icon = request.FILES.get("icon")

        if not name or not name.strip():
            return Response({"RES": False, "msg": "Repository name must not be empty.", "data": ""})

        name = name.strip()
        name = f"{request.user.username}/{name.strip()}"

        if Repository.objects.filter(name=name,created_by=request.user).exists():
            return Response({"RES": False, "msg": f"A repository named '{name}' already exists.", "data": ""})

        repo = Repository.objects.create(name=name, description=description, icon=icon,created_by=request.user)
        serializer = RepositorySerializer(repo)
        return Response({"RES": True, "msg": "Repository created.", "data": serializer.data})

class DeleteMyRepository(BaseClass):
    """
    POST /logic/views/create/delete-my-repository/
    """

    def create(self, request):
        print(request.data)
        return Response({"RES": True, "msg": "Deleted Repository."})



# CREATE USER
class CreateUser(BaseClass):
    """
    /logic/views/create/user/
    POST:
    {
    "username": "rahul123",
    "email": "rahul@gmail.com",
    "name": "Rahul Sharma",
    "is_admin": false  / true
    }
    """

    def create(self, request):
        serializer = UserSerializer(data=request.data)

        if serializer.is_valid():
            user = User.objects.create_user(
                username=serializer.validated_data["username"],
                email=serializer.validated_data.get("email"),
                name=serializer.validated_data.get("name", ""),
                is_superuser=serializer.validated_data.get("is_superuser", False)
            )
            return Response({"RES": "True", "msg": "User create successfully."})
        return Response({"RES": "False", "msg": serializer.errors })

# DELETE USER
class DeleteUser(BaseClass):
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