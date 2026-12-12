from celery import shared_task
from django.utils import timezone
from .models import CliToken


@shared_task
def delete_expired_tokens():
    expired_tokens = CliToken.objects.filter(
        expires_at__isnull=False,
        expires_at__lte=timezone.now()
    )
    deleted_count, _ = expired_tokens.delete()
    return f"{deleted_count} expired tokens deleted."