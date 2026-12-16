from rest_framework.routers import SimpleRouter
from django.urls import path, include
from . import views,create,edit


# ---------------------------------------------------------------------------
# View_Router – Read-only ViewSets (views.py)
# ---------------------------------------------------------------------------

View_Router = SimpleRouter()

View_Router.register("my-repository",views.MyRepository,basename="my-repository")
# View_Router.register("upload-sessions",views.UploadSessionViewSet,basename="upload-sessions",)
View_Router.register("blobs",views.BlobViewSet,basename="blobs")
View_Router.register("manifests",views.ManifestViewSet,basename="manifests")
View_Router.register("repository-manifests",views.RepositoryManifestViewSet,basename="repository-manifests")
View_Router.register("tags",views.TagViewSet,basename="tags")
View_Router.register("user",views.ViewUser,basename="view-user")  #/view/user/
View_Router.register("markdown-template",views.MarkdownTemplateViewSet,basename="get-markdown-templates")
View_Router.register("all-markdown-templates",views.AllMarkdownTemplateViewSet,basename="all-markdown-templates")
# ---------------------------------------------------------------------------
# Create_Router – Create-only ViewSets (create.py)
# ---------------------------------------------------------------------------

Create_Router = SimpleRouter()

Create_Router.register("my-repository",create.MyRepository,basename="create-my-repository")
Create_Router.register("delete-my-repository",create.DeleteMyRepository,basename="delete-my-repository")
Create_Router.register("delete-my-tag",create.DeleteMyTag,basename="delete-my-tag")
Create_Router.register("user",create.CreateUser,basename="create-user")  # create/user/
Create_Router.register("user_delete", create.DeleteUser, basename="delete-user")
Create_Router.register("search-repository",create.MyRepositorySearch,basename="my-search-repository")
Create_Router.register("markdown-template",create.MarkdownTemplateViewSet,basename="create-markdown-templates")
Create_Router.register("del-markdown-template",create.DeleteMarkdownTemplate,basename="del-markdown-templates")
Create_Router.register("repository-size",create.RepositorySize,basename="repository-size")
# ---------------------------------------------------------------------------
# Edit_Router – Create-only ViewSets (edit.py)
# ---------------------------------------------------------------------------
Edit_Router = SimpleRouter()
Edit_Router.register("markdown",edit.RepositoryMarkdown,basename="markdown")
Edit_Router.register("repo-icon",edit.RepositoryIcon,basename="repo-icon")
Edit_Router.register("user",edit.EditUser,basename="edit-user")  # edit/user/
Edit_Router.register("markdown-template",edit.EditMarkdownTemplate,basename="edit-markdown-template") 

urlpatterns = [
    path("view/", include(View_Router.urls), name="master_view"),
    path("create/", include(Create_Router.urls), name="master_create"),
    path("edit/", include(Edit_Router.urls), name="edit_create"),
]
