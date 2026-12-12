"""
Only edit operations are defined here.
URL prefix: /logic/views/edit/<basename>/
"""
from rest_framework.response import Response
from accounts.common import BaseClass,BaseAdminClass
from repo import models
from accounts.models import User

class RepositoryMarkdown(BaseClass):
    """
    POST /logic/views/edit/markdown/
    """
    def create(self, request):
        markdown = request.data.get("markdown")
        repo_id=request.data.get("repo_id")        
        a=models.Repository.objects.get(pk=repo_id)
        a.markdown=markdown
        a.save()
        return Response({"RES": True, "msg": "Markdown Saved"})

class RepositoryIcon(BaseClass):
    """
    POST /logic/views/edit/repo-icon/
    """
    def create(self, request):
        icon = request.FILES.get("icon")
        repo_id=request.data.get("repo_id")        
        a=models.Repository.objects.get(pk=repo_id)
        old_path=a.icon
        a.icon=icon
        a.save()
        if old_path:
            old_path.delete(save=False)
        return Response({"RES": True, "msg": "Markdown Saved"})

class EditUser(BaseAdminClass):
    """
    /logic/views/edit/user/
    POST:

    {
        "user_id": "01a2695c-3283-761c-ba1a-3d8f46f566e5",
        "username": "new_username",
        "name": "New Name",
        "email": "newemail@example.com",
        "password": "NewSecurePassword123",
        "is_superuser": false
    }
    """

    def create(self, request):
        data = request.data
        user_id = data.get("user_id")

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({
                "RES": False,
                "msg": "User not found."
            })

        username = data.get("username")
        email = data.get("email")
        name = data.get("name")
        password = data.get("password")
        is_superuser = data.get("is_superuser")

        if username and User.objects.filter(username=username).exclude(id=user.id).exists():
            return Response({
                "RES": False,
                "msg": "Username already exists."
            })

        try:
            if username is not None:
                user.username = username

            if email is not None:
                user.email = email

            if name is not None:
                user.name = name

            if is_superuser is not None:
                user.is_superuser = is_superuser

            if password:
                user.set_password(password)

            user.save()

            return Response({
                "RES": True,
                "msg": "User updated successfully."
            })

        except Exception:
            return Response({
                "RES": False,
                "msg": "Unable to update user."
            })