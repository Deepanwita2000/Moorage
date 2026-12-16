from django.db import models
import  uuid

class MarkdownTemplate(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid7,editable=False)
    name = models.CharField(max_length=150)
    markdown = models.TextField()
    created_by = models.ForeignKey("accounts.User",on_delete=models.CASCADE, related_name="markdown_templates")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["name", "created_by"],
                name="unique_markdown_template_per_user"
            )
        ]

    def __str__(self):
        return self.name