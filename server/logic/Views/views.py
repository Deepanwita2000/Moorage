"""
Only Read-only operations are defined here.
URL prefix: /logic/views/view/<basename>/
"""
import json
from rest_framework.response import Response
from accounts.common import BaseClass,BaseAdminClass
from repo.models import (Repository,Blob,Manifest,RepositoryManifest,Tag)
# from .serializer import (RepositorySerializer,BlobSerializer,ManifestSerializer,RepositoryManifestSerializer,TagSerializer)
from rest_framework.pagination import PageNumberPagination
from accounts.models import User
from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger
from django.db.models import Count
from django.conf import settings
# ---------------------------------------------------------------------------
# Repository – Read
# ---------------------------------------------------------------------------

class MyRepository(BaseClass):
    """
    Read operations for Repositories.

    list     GET  /logic/views/view/my-repository/?page=<>&size=<>
    retrieve GET  /logic/views/view/my-repository/<id>/
    """
    # TODO need to check annotate part
    def list(self, request):
            paginator = PageNumberPagination()
            paginator.page_size = request.GET.get("size", 10)
    
            repos = Repository.objects.filter(created_by=request.user ).annotate(
                tag_count=Count("tags" , distinct=True), manifest_count=Count("manifests", distinct=True),
                ).order_by("-created_at")
    
            page = paginator.paginate_queryset(repos, request)
    
            data = [
                {
                    "id": repo.id,
                    "name": repo.name,
                    "description": repo.description,
                    # "icon": f"media/{(repo.icon.name)}" if repo.icon else None,#request.build_absolute_uri(repo.icon.url) if repo.icon else None,
                    "icon": f"{settings.MEDIA_URL}{repo.icon.name}" if repo.icon else None,
                    "tag_count": repo.tag_count,
                    "manifest_count": repo.manifest_count,
                    "created_at": repo.created_at,
                    "updated_at": repo.updated_at,
                    "markdown": repo.markdown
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

    def retrieve(self, request, pk=None):
            # TODO remove manifest count, total size of the repo
            try:
                repo = Repository.objects.get(id=pk, created_by=request.user)
            except Repository.DoesNotExist:
                return Response({"RES": False,  "msg": "Repository not found.","data": "" })
    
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
            return Response({"RES": True,"msg": "", "data": data})

  

class BlobViewSet(BaseClass):
    """
    Read operations for Blobs.

    list     GET  /logic/views/view/blobs/     [?repo=<uuid>]
    retrieve GET  /logic/views/view/blobs/<digest>/
    """
    def list(self, request):
        # TODO: need to check this api
        repo_id = request.query_params.get("repo")

        repo_manifests = RepositoryManifest.objects.filter(
            repository__created_by=request.user,
            repository_id=repo_id
        ).select_related("manifest")

        blob_digests = set()

        for rm in repo_manifests:
            try:
                manifest_data = json.loads(bytes(rm.manifest.content))

                config_digest = manifest_data.get("config", {}).get("digest")

                if config_digest:
                    blob_digests.add(config_digest)

                for layer in manifest_data.get("layers", []):
                    layer_digest = layer.get("digest")

                    if layer_digest:
                        blob_digests.add(layer_digest)

            except Exception:
                continue

        qs = Blob.objects.filter(
            digest__in=blob_digests
        ).values(
            "digest",
            "size",
            "created_at"
        )

        data = list(qs)

        return Response({
            "RES": True,
            "msg": "",
            "data": data
        })

   
class ManifestViewSet(BaseClass):
    """
    Read operations for Manifests.

    list     GET  /logic/views/view/manifests/     [?repo=<uuid>]
    retrieve GET  /logic/views/view/manifests/<digest>/
    """
    def list(self, request):
            repo_id = request.query_params.get("repo")
            qs = Manifest.objects.filter(repositories__repository_id=repo_id, repositories__repository__created_by=request.user ).values("digest","media_type", "created_at")
            data = list(qs)
            return Response({"RES": True,"msg": "","data": data})
    
    def retrieve(self, request, pk=None):
            try:
                manifest = Manifest.objects.filter(digest=pk,repositories__repository__created_by=request.user).values( "digest", "media_type","created_at").get()
            except Manifest.DoesNotExist:
                return Response({"RES": False, "msg": "Manifest not found.","data": ""})
    
            return Response({"RES": True,"msg": "","data": manifest})

    # def list(self, request):
    #     repo_id = request.query_params.get("repo")
    #     qs = Manifest.objects.filter(repositories__repository_id=repo_id,repositories__repository__created_by=request.user)
    #     serializer = ManifestSerializer(qs, many=True)
    #     return Response({"RES": True, "msg": "", "data": serializer.data})

    # def retrieve(self, request, pk=None):
    #     try:
    #        manifest= Manifest.objects.get(digest=pk,repositories__repository__created_by=request.user)
    #     except Manifest.DoesNotExist:
    #         return Response({"RES": False, "msg": "Manifest not found.", "data": ""})
    #     serializer = ManifestSerializer(manifest)
    #     return Response({"RES": True, "msg": "", "data": serializer.data})
    

# ---------------------------------------------------------------------------
# RepositoryManifest – Read
# ---------------------------------------------------------------------------

class RepositoryManifestViewSet(BaseClass):
    """
    Read operations for RepositoryManifest (repo <-> manifest links).

    list     GET  /logic/views/view/repository-manifests/     [?repo=<uuid>]
    """

    # def list(self, request):
    #     repo_id = request.query_params.get("repo")
    #     qs = RepositoryManifest.objects.filter(repository__created_by=request.user,repository_id=repo_id).select_related("repository", "manifest")
    #     serializer = RepositoryManifestSerializer(qs, many=True)
    #     return Response({"RES": True, "msg": "", "data": serializer.data})

    def list(self, request):
        repo_id = request.query_params.get("repo")
        qs = RepositoryManifest.objects.filter(repository__created_by=request.user, repository_id=repo_id).values("id",  "repository","repository__name","manifest","manifest__digest","manifest__media_type")
        return Response({"RES": True, "msg": "", "data": list(qs)})


# ---------------------------------------------------------------------------
# Tag – Read
# ---------------------------------------------------------------------------

class TagViewSet(BaseClass):
    """
    Read operations for Tags.

    list     GET  /logic/views/view/tags/     [?repo=<uuid>]
    retrieve GET  /logic/views/view/tags/<id>/

    """
    def list(self, request):
        repo_id = request.query_params.get("repo")

        qs = Tag.objects.filter(
            repository_id=repo_id,
            repository__created_by=request.user
        ).order_by("name").values(
            "id",
            "repository",
            "repository__name",
            "name",
            "manifest",
            "manifest__digest",
            "manifest__media_type",
            "updated_at"
        )

        return Response({
            "RES": True,
            "msg": "","data": list(qs)
        })

    def retrieve(self, request, pk=None):
        try:
            tag = Tag.objects.filter(id=pk,repository__created_by=request.user).values(
                "id",
                "repository",
                "repository__name",
                "name",
                "manifest",
                "manifest__digest",
                "manifest__media_type",
                "updated_at"
            ).get()

        except Tag.DoesNotExist:
            return Response({"RES": False,"msg": "Tag not found.","data": ""})

        return Response({"RES": True,"msg": "","data": tag})

   
# VIEW USERS
class ViewUser(BaseAdminClass):

    def list(self, request):
        users = User.objects.order_by("username").values("id","username","email","name","is_superuser")
        page_number = request.query_params.get("page", 1)
        paginator = Paginator(users, 10)

        try:
            page_obj = paginator.page(page_number)
        except PageNotAnInteger:
            page_obj = paginator.page(1)
        except EmptyPage:
            page_obj = paginator.page(paginator.num_pages)
        return Response({
            "RES": True,
            "count": paginator.count,
            "total_pages": paginator.num_pages,
            "current_page": page_obj.number,
            "next_page": page_obj.next_page_number() if page_obj.has_next() else None,
            "previous_page": page_obj.previous_page_number() if page_obj.has_previous() else None,
            "data": list(page_obj.object_list)
        })

    def create(self, request):
        user_id = request.data.get("user_id")
        try:
            user = User.objects.values(
            "id",
            "username",
            "email",
            "name",
            "is_superuser"
        ).get(id=user_id)
        except User.DoesNotExist:
            return Response({"RES": False, "msg": "User not found"})
        return Response({"RES": True, "data":user})