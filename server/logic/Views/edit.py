"""
Only edit operations are defined here.
URL prefix: /logic/views/edit/<basename>/
"""
from accounts.models import User
from logic.Views.serializer import UserSerializer
from rest_framework.response import Response
from accounts.common import BaseClass
from repo import models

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


from rest_framework.viewsets import ViewSet
from rest_framework.response import Response
from rest_framework import status


# EDIT USER
class EditUser(BaseClass):
    """
    /logic/views/edit/user/
    POST:
    
    {
    "user_id":"01a2695c-3283-761c-ba1a-3d8f46f566e5"
    "username": "new_username",
    "name": "New Name",
    "email": "newemail@example.com",
    "is_admin": false
}
    """

    def create(self, request):
        user_id = request.data.get("user_id")

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({ "RES": "False","msg": "User not found"})

        serializer = UserSerializer(
            user,
            data=request.data,
            partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response({"RES":True, "msg": "User updated successfully"})

        return Response({ "RES": "False","msg": serializer.errors,})