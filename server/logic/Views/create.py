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
from logic.models import MarkdownTemplate
from django.db.models import Q, Count
from rest_framework.pagination import PageNumberPagination

# ---------------------------------------------------------------------------
# Repository – Create
# ---------------------------------------------------------------------------

class MyRepository(BaseClass):
    """
    POST /logic/views/create/my-repository/
    """
    # TODO need to check before pushing
    def create(self, request):

        name = request.data.get("name")
        description = request.data.get("description", "")
        icon = request.FILES.get("icon")
        markdown_template_id = request.data.get("template_id")

        # Validate repository name
        if not name or not name.strip():
            return Response({
                "RES": False,
                "msg": "Repository name must not be empty.",
                "data": ""
            })

        name = f"{request.user.username}/{name.strip()}"

        # Check duplicate repository
        if Repository.objects.filter(
            name=name,
            created_by=request.user
        ).exists():
            return Response({
                "RES": False,
                "msg": f"A repository named '{name}' already exists.",
                "data": ""
            })

        # Get selected Markdown template
        markdown = None

        if markdown_template_id:
            try:
                template = MarkdownTemplate.objects.get(
                    id=markdown_template_id,
                    created_by=request.user
                )
                markdown = template.markdown

            except MarkdownTemplate.DoesNotExist:
                return Response({
                    "RES": False,
                    "msg": "Selected Markdown template not found.",
                    "data": ""
                })

        # Create repository
        repo = Repository.objects.create(
            name=name,
            description=description,
            icon=icon,
            markdown=markdown,
            created_by=request.user
        )

        data = {
            "id": repo.id,
            "name": repo.name,
            "description": repo.description,
            "icon": f"{settings.MEDIA_URL}{repo.icon.name}" if repo.icon else None, #TODO test for production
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





class MyRepositorySearch(BaseClass):
    """
    Search repositories.

    POST /logic/views/view/search-repository/?page=1&size=10
    BODY
    {
    "search": ""
    }
    """

    def create(self, request):

        search_term = request.data.get("search", "").strip()

        paginator = PageNumberPagination()
        paginator.page_size = request.GET.get("size", 10)

        if not search_term:
            return Response({
                "RES": True,
                "data": [],
                "count": 0,
                "next": None,
                "previous": None
            })

        repos = Repository.objects.filter(
            Q(name__icontains=search_term) |
            Q(description__icontains=search_term) |
            Q(markdown__icontains=search_term),
            created_by=request.user
        ).annotate(
            tag_count=Count("tags", distinct=True),
            manifest_count=Count("manifests", distinct=True)
        ).order_by("-created_at").values(
            "id",
            "name",
            "description",
            "icon",
            "tag_count",
            "manifest_count",
            "created_at",
            "updated_at",
            "markdown"
        )

        page = paginator.paginate_queryset(repos, request)

        data = [
            {
                **repo,
                "icon": (
                    f"{settings.MEDIA_URL}{repo['icon']}"
                    if repo["icon"] else None
                )
            }
            for repo in page
        ]

        return Response({
            "RES": True,
            "data": data,
            "count": paginator.page.paginator.count,
            "next": paginator.get_next_link(),
            "previous": paginator.get_previous_link()
        })





# Markdonw Templates
class MarkdownTemplateViewSet(BaseClass):

    """
    To Create Markdown Template API

    POST    /logic/views/create/markdown-template/
    {
    "name": "Django API Documentation",
    "markdown": "# API Documentation\n\n## Overview\n\nThis API manages repositories."
}
    """
    def create(self, request):
        print(request.data)

        name = request.data.get("name", "").strip()
        markdown = request.data.get("markdown", "")

        if not name:
            return Response({
                "RES": False,
                "msg": "Template name is required.",
                "data": ""
            })

        if not markdown.strip():
            return Response({
                "RES": False,
                "msg": "Markdown content is required.",
                "data": ""
            })

        if MarkdownTemplate.objects.filter(
            name=name,
            created_by=request.user
        ).exists():
            return Response({
                "RES": False,
                "msg": "Template with this name already exists.",
                "data": ""
            })

        template = MarkdownTemplate.objects.create(
            name=name,
            markdown=markdown,
            created_by=request.user
        )

        data = {
            "id": template.id,
            "name": template.name,
            "markdown": template.markdown,
            "created_at": template.created_at,
            "updated_at": template.updated_at
        }

        return Response({
            "RES": True,
            "msg": "Markdown template created successfully.",
            "data": data
        })



class DeleteMarkdownTemplate(BaseClass):
    """
       To  Delete Markdown Template API
    
        POST    /logic/views/create/markdown-template/
        Body:   {"id" : 1}
       
        """
    def create(self, request):
        pk = request.data.get("id")

        try:
            template = MarkdownTemplate.objects.get(id=pk,created_by=request.user)

        except MarkdownTemplate.DoesNotExist:
            return Response({"RES": False,"msg": "Markdown template not found."})

        template.delete()
        return Response({"RES": True,"msg": "Markdown template deleted successfully."})    


class RepositorySize(BaseClass):
    """
        POST /logic/views/create/repository-size/
        {"id": "repo_id"}
    """
    #TODO need to paste the actual code here
    def create(self,request):
        print(request.data)
        pk = request.data.get("id")
        return Response({
                    "RES": True,
                    "data": "Size: 0 GB"
                })
