from repo.models import *
from pathlib import Path
from celery import shared_task
from django.db import transaction
#TODO: add error handeling and retry logic later
@shared_task
def delete_tag(manifest_id,repo_id):
   """
   Use this function to deleted a tag
   """
   blobs=delete_tag_from_repo(manifest_id,repo_id)
   delete_unused_blobs.delay(blobs)


def delete_tag_from_repo(manifest_id,repo_id):
    """
    Delete A tag and it's relations, doesn't deleted a blob here
    """
    manifest=Manifest.objects.get(pk=manifest_id)
    repo=Repository.objects.get(pk=repo_id)
    # checking if other tags of that repo uses same manifest or not
    if Tag.objects.filter(repository=repo,manifest=manifest).exists():
        return []
    # get all blobs list used by this tag and remove them then the manifest
    bolbs_id_list=list(
        ManifestBlob.objects.filter(manifest=manifest).values_list("blob_id", flat=True)
    )
    # removeing the connections
    RepositoryManifest.objects.filter(repository=repo, manifest=manifest).delete()
    #Checking if the Repo uses differnt manifest or not
    repo_manifests = RepositoryManifest.objects.filter(repository=repo).values("manifest_id")
    still_used = ManifestBlob.objects.filter(
    manifest_id__in=repo_manifests,
    blob_id__in=bolbs_id_list,
    ).values_list("blob_id", flat=True)

    RepositoryBlob.objects.filter(
        repository=repo, blob_id__in=bolbs_id_list
    ).exclude(blob_id__in=still_used).delete()
    if not RepositoryManifest.objects.filter(manifest=manifest).exists():
        manifest.delete()
    return bolbs_id_list


@shared_task
def delete_repo(repo_id):
    blobs_to_check=[]
    with transaction.atomic():
        repo=Repository.objects.get(pk=repo_id,active=False) #handel error here
        for i in repo.tags.all().values("manifest_id"):
            blobs=delete_tag_from_repo(i["manifest_id"],repo_id)
            blobs_to_check.extend(blobs)
        # collecting rest of the blobs
        second_list=RepositoryBlob.objects.filter(repository=repo).exclude(blob_id__in=blobs_to_check).values_list("blob_id",flat=True)
        blobs_to_check.extend(second_list)
        # final unique list
        blobs_to_check=list(set(blobs_to_check))
        # deleted all the tem path from the upload session
        files=[i.get_temp_path() for i in UploadSession.objects.filter(repo=repo)]
        for f in files:
            Path(f).unlink(missing_ok=True)
        # check if the manifest being used by other repo or not
        old_manifests=list(RepositoryManifest.objects.filter(repository=repo).values_list("manifest_id",flat=True))
        repo.delete()
        Manifest.objects.filter(digest__in=old_manifests).exclude(
        digest__in=RepositoryManifest.objects.values("manifest_id")
        ).delete()
        #will later check the blobs
    # runs after commited is done
    delete_unused_blobs.delay(blobs_to_check)
    
    


@shared_task
def delete_unused_blobs(digests):
    for digest in digests:
        with transaction.atomic():
            # lock the row: a push finishing at the same moment has to wait for us
            blob = Blob.objects.select_for_update().filter(digest=digest).first()
            if not blob:
                continue

            # CHECK AGAIN: someone may have pushed this layer since the API request
            in_use = (
                ManifestBlob.objects.filter(blob=blob).exists()
                or RepositoryBlob.objects.filter(blob=blob).exists()
            )
            if in_use:
                continue                      # still used -> keep

            #nobody uses it -> delete the file, then the row
            Path(blob.storage_path).unlink(missing_ok=True)
            blob.delete()