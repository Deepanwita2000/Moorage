from rest_framework import status
from accounts.models import CliToken
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
import json

@require_POST
@csrf_exempt
def cli_login(request):
    data = json.loads(request.body)
    username:str=data.get("username","").strip()
    token=data.get("token","").strip()
    if not CliToken.objects.filter(user__username=username,token=token).exists():
        return JsonResponse({},status=status.HTTP_404_NOT_FOUND)
    return JsonResponse({},status=status.HTTP_200_OK)


# @require_POST
# def search_repo(request):
#     repo_name=request.POST.get("repo_name")

