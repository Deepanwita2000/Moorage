
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL 


export function resolveAssetUrl(path?: string | null): string {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  return path.startsWith("/")
    ? `${API_BASE_URL}${path}`
    : `${API_BASE_URL}/${path}`;
}

export interface UserProfile {
  username: string;
  email: string;
  full_name: string;
  is_admin?: boolean;
}

export interface Repository {
  id: string;
  name: string;
  description: string;
  icon: string | null;
  tag_count: number;
  manifest_count: number;
  created_at: string;
  updated_at: string;
  markdown?: string | null;
}

export interface UploadSession {
  id: string;
  repo: string;
  repo_name: string;
  offset: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface BlobItem {
  digest: string;
  size: number;
  storage_path: string;
  created_at: string;
}

export interface ManifestItem {
  digest: string;
  media_type: string;
  created_at: string;
}

export interface RepositoryManifest {
  id: number;
  repository: string;
  repository_name: string;
  manifest: string;
  manifest_digest: string;
  manifest_media_type: string;
}

export interface TagItem {
  id: number;
  repository: string;
  repository_name: string;
  name: string;
  manifest: string;
  manifest_digest: string;
  manifest_media_type: string;
  updated_at: string;
}

export interface AccessTokenData {
  id?: string; // UUID, needed for update/delete
  token?: string; // only present in the create response
  username?: string;
  name: string;
  description?: string;
  created_at?: string | null;
  updated_at?: string | null;
  expires_at?: string | null;
  is_active: boolean;
}

export interface ManagedUser {
  id?: string;
  user_id?: string;
  username: string;
  name?: string;
  full_name?: string;
  email?: string | null;
  is_admin?: boolean;
  is_superuser?: boolean;
  password?: string;
  created_at?: string | null;
  updated_at?: string | null;
}

interface ApiResponse<T> {
  RES: boolean;
  msg?: string;
  data?: T;
  status?: number;
  count?: number;
  total_pages?: number;
  current_page?: number;
  next_page?: number | string | null;
  previous_page?: number | string | null;
}

const AUTH_CHANGE_EVENT = "docvault-auth-change";

// Token & role storage helpers
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
}

export function getIsAdmin(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("is_admin") === "true";
}

export function setIsAdminFlag(isAdmin: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("is_admin", isAdmin ? "true" : "false");
  document.cookie = `is_admin=${isAdmin ? "true" : "false"}; path=/; max-age=86400; SameSite=Lax`;
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function subscribeAuthChange(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === "is_admin" || e.key === "auth_token" || e.key === null) {
      callback();
    }
  };
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

let isRedirectingToLogin = false;

export function setAuthToken(token: string): void {
  isRedirectingToLogin = false;
  if (typeof window === "undefined") return;
  localStorage.setItem("auth_token", token);
  // Also store in document.cookie for SSR / route handlers
  document.cookie = `auth_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`;
}

export function removeAuthToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("auth_token");
  localStorage.removeItem("username");
  localStorage.removeItem("is_admin");
  document.cookie = "auth_token=; path=/; max-age=0";
  document.cookie = "username=; path=/; max-age=0";
  document.cookie = "is_admin=; path=/; max-age=0";
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function handleUnauthorized(): void {
  removeAuthToken();
  if (
    typeof window !== "undefined" &&
    !isRedirectingToLogin &&
    window.location.pathname !== "/login"
  ) {
    isRedirectingToLogin = true;
    window.location.replace("/login");
  }
}

// Core fetch helper with Authorization: Token <token>
export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const token = getAuthToken();
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Token ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const json = await response.json().catch(() => ({
    RES: false,
    msg: `Failed to parse response (${response.status} ${response.statusText})`,
    data: null as unknown as T,
  }));

  if (response.status === 401) {
    handleUnauthorized();
    return {
      RES: false,
      status: 401,
      msg:
        json.msg ||
        json.detail ||
        json.message ||
        "Session expired or unauthorized. Please log in again.",
      data: (json.data ?? null) as T,
    };
  }

  if (!response.ok && json.RES === undefined) {
    return {
      RES: false,
      status: response.status,
      msg:
        json.detail ||
        json.message ||
        `Request failed with status ${response.status}`,
      data: json.data || (null as unknown as T),
    };
  }

  return {
    ...json,
    status: response.status,
  };
}

// API methods matching the API Reference
export const api = {
  // Authentication
  async login(username: string, password: string) {
    const url = `${API_BASE_URL}/auth/login/`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json().catch(() => ({}));
    const serverError =
      data.msg ||
      data.message ||
      data.detail ||
      data.error ||
      data.non_field_errors?.[0];

    if (!res.ok || data.RES === false) {
      throw new Error(serverError || "Login failed");
    }

    // Extract token (supports { token }, { key }, { data: { token } })
    const token = data.token || data.key || data.data?.token || data.data?.key;
    if (!token) {
      throw new Error(serverError || "Login failed");
    }
    setAuthToken(token);
    const isAdmin = Boolean(data.data?.is_admin ?? data.is_admin ?? false);
    setIsAdminFlag(isAdmin);
    if (typeof window !== "undefined") {
      localStorage.setItem("username", username);
      document.cookie = `username=${encodeURIComponent(username)}; path=/; max-age=86400; SameSite=Lax`;
    }
    return data;
  },

  async logout() {
    const token = getAuthToken();
    try {
      if (token) {
        await fetch(`${API_BASE_URL}/auth/logout/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
        });
      }
    } finally {
      removeAuthToken();
    }
  },

  // Profile API: GET /auth/my-profile/
  async getMyProfile(): Promise<ApiResponse<UserProfile>> {
    const res = await apiFetch<UserProfile>("/auth/my-profile/");
    if (res.RES && res.data && typeof res.data.is_admin === "boolean") {
      setIsAdminFlag(res.data.is_admin);
    }
    return res;
  },

  // Access Token APIs: /auth/my-token/
  async getMyToken(page: number = 1): Promise<ApiResponse<AccessTokenData[]>> {
    return apiFetch<AccessTokenData[]>(`/auth/my-token/?page=${page}`);
  },

  async createMyToken(payload: {
    name: string;
    description?: string;
    days?: number; // omit for no expiry
  }): Promise<ApiResponse<AccessTokenData>> {
    const body: Record<string, unknown> = {
      name: payload.name,
      description: payload.description ?? "",
    };
    if (payload.days) body.days = payload.days;

    return apiFetch<AccessTokenData>("/auth/my-token/", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async updateMyToken(payload: {
    id: string;
    name?: string;
    description?: string;
    is_active?: boolean;
    days?: number | null; // undefined = keep current, null = never expires, number = days from now
  }): Promise<ApiResponse<unknown>> {
    return apiFetch<unknown>("/auth/update-my-token/", {
      method: "POST",
      body: JSON.stringify(payload), // undefined fields are dropped, null is kept
    });
  },

  // POST /auth/del-my-token/
  async deleteMyToken(id: string): Promise<ApiResponse<unknown>> {
    return apiFetch<unknown>("/auth/del-my-token/", {
      method: "POST",
      body: JSON.stringify({ id }),
    });
  },

  // Repositories
  async getRepositories(page: number = 1): Promise<ApiResponse<any>> {
    return apiFetch<any>(`/logic/views/view/my-repository/?page=${page}`);
  },

  async getRepository(id: string): Promise<ApiResponse<Repository>> {
    return apiFetch<Repository>(`/logic/views/view/my-repository/${id}/`);
  },

  async editMarkdown(
    repoId: string,
    markdown: string,
  ): Promise<ApiResponse<unknown>> {
    const payload = { markdown, repo_id: repoId };
    let res = await apiFetch<unknown>("/logic/views/edit/markdown/", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!res.RES && res.status !== 401) {
      res = await apiFetch<unknown>("/logic/views/edit/markdown", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    return res;
  },

  async editRepoIcon(
    repoId: string,
    iconFile: File,
  ): Promise<ApiResponse<{ icon?: string; [key: string]: unknown }>> {
    const formData = new FormData();
    formData.append("icon", iconFile);
    formData.append("repo_id", repoId);

    let res = await apiFetch<{ icon?: string; [key: string]: unknown }>(
      "/logic/views/edit/repo-icon/",
      {
        method: "POST",
        body: formData,
      },
    );

    if (!res.RES && res.status !== 401) {
      // Fallback without trailing slash
      res = await apiFetch<{ icon?: string; [key: string]: unknown }>(
        "/logic/views/edit/repo-icon",
        {
          method: "POST",
          body: formData,
        },
      );
    }

    return res;
  },

  async updateRepository(
    id: string,
    payload: {
      name?: string;
      description?: string;
      markdown?: string;
    },
  ): Promise<ApiResponse<Repository>> {
    // Primary: POST /logic/views/update/my-repository/
    let res = await apiFetch<Repository>("/logic/views/update/my-repository/", {
      method: "POST",
      body: JSON.stringify({ id, ...payload }),
    });

    if (!res.RES && res.status !== 401) {
      // Fallback 1: POST /logic/views/update/my-repository/<id>/
      res = await apiFetch<Repository>(
        `/logic/views/update/my-repository/${encodeURIComponent(id)}/`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
    }

    if (!res.RES && res.status !== 401) {
      // Fallback 2: PATCH /logic/views/view/my-repository/<id>/
      res = await apiFetch<Repository>(
        `/logic/views/view/my-repository/${encodeURIComponent(id)}/`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
      );
    }

    if (!res.RES && res.status !== 401) {
      // Fallback 3: PUT /logic/views/view/my-repository/<id>/
      res = await apiFetch<Repository>(
        `/logic/views/view/my-repository/${encodeURIComponent(id)}/`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      );
    }

    return res;
  },

  async createRepository(payload: {
    name: string;
    description: string;
    icon?: File | null;
  }): Promise<ApiResponse<Repository>> {
    if (payload.icon) {
      const formData = new FormData();
      formData.append("name", payload.name);
      formData.append("description", payload.description);
      formData.append("icon", payload.icon);

      return apiFetch<Repository>("/logic/views/create/my-repository/", {
        method: "POST",
        body: formData,
      });
    }

    return apiFetch<Repository>("/logic/views/create/my-repository/", {
      method: "POST",
      body: JSON.stringify({
        name: payload.name,
        description: payload.description,
      }),
    });
  },

  async deleteRepository(
    id: string,
    name?: string,
  ): Promise<ApiResponse<unknown>> {
    // Primary: POST /logic/views/create/delete-my-repository/
    let res = await apiFetch<unknown>(
      "/logic/views/create/delete-my-repository/",
      {
        method: "POST",
        body: JSON.stringify({ id, repository: id, name }),
      },
    );

    // Fallback: parameterized path
    if (
      !res.RES &&
      res.status !== 401 &&
      res.msg &&
      (res.msg.includes("404") ||
        res.msg.includes("405") ||
        res.msg.includes("Failed"))
    ) {
      res = await apiFetch<unknown>(
        `/logic/views/create/delete-my-repository/${encodeURIComponent(id)}/`,
        {
          method: "POST",
          body: JSON.stringify({ id, repository: id, name }),
        },
      );
    }

    // Additional Fallback: DELETE /logic/views/delete/my-repository/<id>/
    if (
      !res.RES &&
      res.status !== 401 &&
      res.msg &&
      (res.msg.includes("404") || res.msg.includes("405"))
    ) {
      res = await apiFetch<unknown>(
        `/logic/views/delete/my-repository/${encodeURIComponent(id)}/`,
        {
          method: "DELETE",
        },
      );
    }

    return res;
  },

  // Upload Sessions
  async getUploadSessions(
    repoId?: string,
  ): Promise<ApiResponse<UploadSession[]>> {
    const query = repoId ? `?repo=${encodeURIComponent(repoId)}` : "";
    return apiFetch<UploadSession[]>(
      `/logic/views/view/upload-sessions/${query}`,
    );
  },

  async getUploadSession(id: string): Promise<ApiResponse<UploadSession>> {
    return apiFetch<UploadSession>(`/logic/views/view/upload-sessions/${id}/`);
  },

  async createUploadSession(payload: {
    repo: string;
    status?: string;
  }): Promise<ApiResponse<UploadSession>> {
    return apiFetch<UploadSession>("/logic/views/create/upload-sessions/", {
      method: "POST",
      body: JSON.stringify({ status: "pending", ...payload }),
    });
  },

  // Blobs
  async getBlobs(repoId?: string): Promise<ApiResponse<BlobItem[]>> {
    const query = repoId ? `?repo=${encodeURIComponent(repoId)}` : "";
    return apiFetch<BlobItem[]>(`/logic/views/view/blobs/${query}`);
  },

  async getBlob(digest: string): Promise<ApiResponse<BlobItem>> {
    return apiFetch<BlobItem>(
      `/logic/views/view/blobs/${encodeURIComponent(digest)}/`,
    );
  },

  // Manifests
  async getManifests(repoId?: string): Promise<ApiResponse<ManifestItem[]>> {
    const query = repoId ? `?repo=${encodeURIComponent(repoId)}` : "";
    return apiFetch<ManifestItem[]>(`/logic/views/view/manifests/${query}`);
  },

  async getManifest(digest: string): Promise<ApiResponse<ManifestItem>> {
    return apiFetch<ManifestItem>(
      `/logic/views/view/manifests/${encodeURIComponent(digest)}/`,
    );
  },

  // Repository Manifests
  async getRepositoryManifests(
    repoId?: string,
  ): Promise<ApiResponse<RepositoryManifest[]>> {
    const query = repoId ? `?repo=${encodeURIComponent(repoId)}` : "";
    return apiFetch<RepositoryManifest[]>(
      `/logic/views/view/repository-manifests/${query}`,
    );
  },

  async createRepositoryManifest(payload: {
    repository: string;
    manifest: string;
  }): Promise<ApiResponse<RepositoryManifest>> {
    return apiFetch<RepositoryManifest>(
      "/logic/views/create/repository-manifests/",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  // Tags
  async getTags(repoId?: string): Promise<ApiResponse<TagItem[]>> {
    const query = repoId ? `?repo=${encodeURIComponent(repoId)}` : "";
    return apiFetch<TagItem[]>(`/logic/views/view/tags/${query}`);
  },

  async getTag(id: number | string): Promise<ApiResponse<TagItem>> {
    return apiFetch<TagItem>(`/logic/views/view/tags/${id}/`);
  },

  async createTag(payload: {
    repository: string;
    name: string;
    manifest: string;
  }): Promise<ApiResponse<TagItem>> {
    return apiFetch<TagItem>("/logic/views/create/tags/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async deleteTag(tagId: number | string): Promise<ApiResponse<unknown>> {
    return apiFetch<unknown>("/logic/views/create/delete-my-tag/", {
      method: "POST",
      body: JSON.stringify({ tag_id: tagId }),
    });
  },

  async deleteTags(
    tagIds: Array<number | string>,
  ): Promise<{
    deletedIds: Array<number | string>;
    failedIds: Array<number | string>;
    errorMsg?: string;
    status?: number;
  }> {
    const deletedIds: Array<number | string> = [];
    const failedIds: Array<number | string> = [];
    let errorMsg: string | undefined;
    let status: number | undefined;

    for (const tagId of tagIds) {
      const res = await this.deleteTag(tagId);
      if (res.status === 401) {
        return {
          deletedIds,
          failedIds: tagIds.filter((id) => !deletedIds.includes(id)),
          errorMsg: res.msg,
          status: 401,
        };
      }
      if (res && res.RES) {
        deletedIds.push(tagId);
      } else {
        failedIds.push(tagId);
        if (!errorMsg) {
          errorMsg = res?.msg || "Failed to delete selected tags.";
        }
        status = res?.status;
      }
    }

    return { deletedIds, failedIds, errorMsg, status };
  },

  // Users CRUD (all authenticated via Token header in apiFetch)
  async getUsers(
    page: number = 1,
  ): Promise<ApiResponse<ManagedUser[] | Record<string, unknown>>> {
    return apiFetch<ManagedUser[] | Record<string, unknown>>(
      `/logic/views/view/user/?page=${page}`,
      {
        method: "GET",
      },
    );
  },

  async getUserById(userId: string): Promise<ApiResponse<ManagedUser>> {
    return apiFetch<ManagedUser>("/logic/views/view/user/", {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    });
  },

  async createUser(payload: {
    username: string;
    name: string;
    password?: string;
    email?: string;
    is_admin: boolean;
  }): Promise<ApiResponse<ManagedUser>> {
    const body: Record<string, unknown> = {
      username: payload.username,
      name: payload.name,
      is_admin: payload.is_admin,
    };
    if (payload.password !== undefined && payload.password !== "") {
      body.password = payload.password;
    }
    if (payload.email !== undefined && payload.email.trim() !== "") {
      body.email = payload.email.trim();
    }

    return apiFetch<ManagedUser>("/logic/views/create/user/", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async editUser(payload: {
    user_id: string;
    username: string;
    name: string;
    password?: string;
    email?: string;
    is_superuser: boolean;
  }): Promise<ApiResponse<ManagedUser>> {
    const body: Record<string, unknown> = {
      user_id: payload.user_id,
      username: payload.username,
      name: payload.name,
      is_superuser: payload.is_superuser,
    };
    if (payload.password !== undefined && payload.password !== "") {
      body.password = payload.password;
    }
    if (payload.email !== undefined) {
      body.email = payload.email.trim();
    }

    return apiFetch<ManagedUser>("/logic/views/edit/user/", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async deleteUser(userId: string): Promise<ApiResponse<unknown>> {
    return apiFetch<unknown>("/logic/views/create/user_delete/", {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    });
  },
};
