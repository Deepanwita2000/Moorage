"""
Only edit operations are defined here.
URL prefix: /logic/views/edit/<basename>/
"""
from rest_framework.response import Response
from accounts.common import BaseClass,BaseAdminClass
from logic.models import MarkdownTemplate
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


class EditMarkdownTemplate(BaseClass):

    """
    Edit Markdown Template API

    POST    /logic/views/edit/markdown-template/
    {
    "id": "your-template-uuid",
    "name": "Updated Template",
    "markdown": "# Updated Markdown"
}
    """

    def create(self, request):
        template_id = request.data.get("id")
        name = request.data.get("name")
        markdown = request.data.get("markdown")
        if not template_id:
            return Response({"RES": False,"msg": "Template ID is required."})
        if name is None and markdown is None:
            return Response({"RES": False,"msg": "At least one field (name or markdown) is required."})

        try:
            template = MarkdownTemplate.objects.get(id=template_id,created_by=request.user)
        except MarkdownTemplate.DoesNotExist:
            return Response({"RES": False,"msg": "Markdown template not found."})

        if name is not None:
            if not isinstance(name, str) or not name.strip():
                return Response({"RES": False,"msg": "Template name cannot be empty."})
            template.name = name.strip()

        if markdown is not None:
            if not isinstance(markdown, str):
                return Response({"RES": False,"msg": "Markdown must be a string."})
            template.markdown = markdown

        template.save()
        return Response({"RES": True,"msg": "Markdown template updated successfully."})