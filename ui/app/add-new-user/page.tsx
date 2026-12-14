"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Users,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldAlert,
  ArrowLeft,
} from "lucide-react";
import { api, API_BASE_URL, ManagedUser, getIsAdmin } from "@/lib/api";
import { useIsAdmin } from "@/lib/useIsAdmin";
import PaginationBar, { extractPaginationMeta } from "@/components/PaginationBar";

function getUserId(user: ManagedUser): string {
  return user.user_id || user.id || "";
}

function getDisplayName(user: ManagedUser): string {
  return user.name || user.full_name || "";
}

function normalizeUsers(data: unknown): ManagedUser[] {
  if (Array.isArray(data)) return data as ManagedUser[];
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (Array.isArray(d.results)) return d.results as ManagedUser[];
    if (Array.isArray(d.users)) return d.users as ManagedUser[];
    if (Array.isArray(d.items)) return d.items as ManagedUser[];
    if (Array.isArray(d.data)) return d.data as ManagedUser[];
  }
  return [];
}

function normalizeSingleUser(data: unknown): ManagedUser | null {
  if (Array.isArray(data)) {
    return (data[0] as ManagedUser) || null;
  }
  if (data && typeof data === "object") {
    return data as ManagedUser;
  }
  return null;
}

export default function AddNewUserPage() {
  const router = useRouter();
  const isCurrentUserAdmin = useIsAdmin();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [hasNext, setHasNext] = useState<boolean | null>(null);
  const [hasPrev, setHasPrev] = useState<boolean | null>(null);

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [email, setEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Edit user modal
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editEmail, setEditEmail] = useState("");
  const [editIsAdmin, setEditIsAdmin] = useState(false);
  const [isLoadingEditUser, setIsLoadingEditUser] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleRefresh = () => setRefreshKey((k) => k + 1);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage === currentPage || isLoading) return;
    if (totalPages !== null && newPage > totalPages) return;
    setCurrentPage(newPage);
  };

  // Close modals on Escape
  useEffect(() => {
    if (!editTarget && !deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (editTarget && !isSavingEdit) {
        setEditTarget(null);
        setEditError("");
      }
      if (deleteTarget && !isDeleting) setDeleteTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editTarget, deleteTarget, isSavingEdit, isDeleting]);

  // Redirect non-admin users away from /add-new-user
  useEffect(() => {
    if (!getIsAdmin()) {
      router.replace("/");
    }
  }, [isCurrentUserAdmin, router]);

  // GET /logic/views/view/user/?page=<page>
  useEffect(() => {
    if (!isCurrentUserAdmin) return;
    let isCancelled = false;

    async function loadUsers() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const res = await api.getUsers(currentPage);
        if (isCancelled) return;

        if (res.RES) {
          const meta = extractPaginationMeta(res);
          setUsers(normalizeUsers(res.data));
          setTotalCount(meta.count);
          setTotalPages(meta.totalPages);
          setHasNext(meta.hasNext);
          setHasPrev(meta.hasPrev);
        } else {
          setUsers([]);
          if (currentPage > 1) {
            setHasNext(false);
          }
          if (res.msg) setErrorMsg(res.msg);
        }
      } catch {
        if (!isCancelled) {
          setErrorMsg("Could not connect to API server at " + API_BASE_URL);
          setUsers([]);
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    loadUsers();
    return () => {
      isCancelled = true;
    };
  }, [refreshKey, currentPage, isCurrentUserAdmin]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        getDisplayName(u).toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  // POST /logic/views/create/user/
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedUsername = username.trim();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedUsername) {
      setErrorMsg("Username is required.");
      return;
    }
    if (!trimmedName) {
      setErrorMsg("Name is required.");
      return;
    }
    if (!password) {
      setErrorMsg("Password is required.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await api.createUser({
        username: trimmedUsername,
        name: trimmedName,
        password,
        email: trimmedEmail || undefined,
        is_admin: isAdmin,
      });

      if (res.RES) {
        setSuccessMsg(res.msg || `User "${trimmedUsername}" created successfully.`);
        setUsername("");
        setName("");
        setPassword("");
        setShowCreatePassword(false);
        setEmail("");
        setIsAdmin(false);
        setShowCreateForm(false);
        if (currentPage !== 1) {
          setCurrentPage(1);
        } else {
          handleRefresh();
        }
      } else {
        setErrorMsg(res.msg || "Failed to create user.");
      }
    } catch {
      setErrorMsg("Failed to create user: Could not reach API server.");
    } finally {
      setIsCreating(false);
    }
  };

  // Open Edit Modal & fetch fresh single user via POST /logic/views/view/user/
  const handleOpenEdit = async (user: ManagedUser) => {
    const uid = getUserId(user);
    setEditTarget(user);
    setEditUsername(user.username || "");
    setEditName(getDisplayName(user));
    setEditPassword("");
    setShowEditPassword(false);
    setEditEmail(user.email || "");
    setEditIsAdmin(Boolean(user.is_superuser ?? user.is_admin));
    setEditError("");
    setSuccessMsg("");
    setErrorMsg("");

    if (!uid) return;
    setIsLoadingEditUser(true);
    try {
      const res = await api.getUserById(uid);
      const fresh = res.RES ? normalizeSingleUser(res.data) : null;
      if (fresh) {
        setEditTarget(fresh);
        setEditUsername(fresh.username || "");
        setEditName(getDisplayName(fresh));
        setEditEmail(fresh.email || "");
        setEditIsAdmin(Boolean(fresh.is_superuser ?? fresh.is_admin));
      }
    } catch {
      // Fall back to row data
    } finally {
      setIsLoadingEditUser(false);
    }
  };

  // POST /logic/views/edit/user/
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;

    const uid = getUserId(editTarget);
    const trimmedUsername = editUsername.trim();
    const trimmedName = editName.trim();
    const trimmedEmail = editEmail.trim();

    if (!uid) {
      setEditError("User ID is missing.");
      return;
    }
    if (!trimmedUsername) {
      setEditError("Username is required.");
      return;
    }
    if (!trimmedName) {
      setEditError("Name is required.");
      return;
    }

    setIsSavingEdit(true);
    setEditError("");
    try {
      const res = await api.editUser({
        user_id: uid,
        username: trimmedUsername,
        name: trimmedName,
        password: editPassword || undefined,
        email: trimmedEmail,
        is_superuser: editIsAdmin,
      });

      if (res.RES) {
        setEditTarget(null);
        setSuccessMsg(res.msg || `User "${trimmedUsername}" updated successfully.`);
        handleRefresh();
      } else {
        setEditError(res.msg || "Failed to update user.");
      }
    } catch {
      setEditError("Failed to update user: Could not reach API server.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // POST /logic/views/create/user_delete/
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const uid = getUserId(deleteTarget);
    if (!uid) {
      setErrorMsg("Cannot delete user: user_id is missing.");
      setDeleteTarget(null);
      return;
    }

    setIsDeleting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await api.deleteUser(uid);
      if (res.RES) {
        setDeleteTarget(null);
        setSuccessMsg(res.msg || `User "${deleteTarget.username}" deleted successfully.`);
        if (users.length === 1 && currentPage > 1) {
          setCurrentPage((p) => p - 1);
        } else {
          handleRefresh();
        }
      } else {
        setDeleteTarget(null);
        setErrorMsg(res.msg || "Failed to delete user.");
      }
    } catch {
      setDeleteTarget(null);
      setErrorMsg("Failed to delete user: Could not reach API server.");
    } finally {
      setIsDeleting(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-100";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5";
  const primaryBtn =
    "px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900 transition-colors shadow-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
  const secondaryBtn =
    "px-4 py-2 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50";

  if (!isCurrentUserAdmin) {
    return (
      <div className="w-full py-16 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Admin access required
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              You do not have permission to view this page.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Repositories</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Users
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Create, view, edit, and delete user accounts.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition-colors cursor-pointer"
            title="Refresh users"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          {!showCreateForm && (
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(true);
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={primaryBtn}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add new user</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Success Toast */}
      {successMsg && (
        <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {/* Create User Form Card */}
      {showCreateForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Add New User
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Fill in the details below to create a new account.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              disabled={isCreating}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateUser} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="create-name" className={labelClass}>
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="create-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="create-username" className={labelClass}>
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  id="create-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. rahul123"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="create-email" className={labelClass}>
                  Email <span className="text-zinc-400 font-normal normal-case">(optional)</span>
                </label>
                <input
                  id="create-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. rahul@gmail.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="create-password" className={labelClass}>
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="create-password"
                    type={showCreatePassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className={`${inputClass} pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((v) => !v)}
                    className="absolute inset-y-0 right-0 px-2.5 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    title={showCreatePassword ? "Hide password" : "Show password"}
                  >
                    {showCreatePassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                <input
                  type="checkbox"
                  checked={isAdmin}
                  onChange={(e) => setIsAdmin(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
                />
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  Is Admin
                </span>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                disabled={isCreating}
                className={secondaryBtn}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className={primaryBtn}
              >
                {isCreating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create user</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by username, name, or email..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Users className="w-3.5 h-3.5" />
            <span>
              {filteredUsers.length} of {users.length} users
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Username</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {isLoading && users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-zinc-500">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-zinc-500">
                    {users.length === 0
                      ? "No users found. Click 'Add new user' to create one."
                      : "No users match your search query."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user, idx) => {
                  const uid = getUserId(user) || `${user.username}-${idx}`;
                  const displayName = getDisplayName(user);
                  return (
                    <tr
                      key={uid}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                        {displayName || "—"}
                      </td>

                      <td className="px-4 py-3 font-mono text-zinc-700 dark:text-zinc-300">
                        {user.username}
                      </td>

                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {user.email ? (
                          <span className="inline-flex items-center gap-1.5">
                            {/* <Mail className="w-3.5 h-3.5 text-zinc-400" /> */}
                            {user.email}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {Boolean(user.is_superuser ?? user.is_admin) ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                            {/* <Shield className="w-3 h-3" /> */}
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            {/* <UserIcon className="w-3 h-3 text-zinc-400" /> */}
                            User
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                            title="Edit user"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 transition-colors cursor-pointer"
                            title="Delete user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          hasNext={hasNext}
          hasPrev={hasPrev}
          itemCount={users.length}
          isLoading={isLoading}
          onPageChange={handlePageChange}
        />
      </div>

      {/* Edit User Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => {
            if (!isSavingEdit) {
              setEditTarget(null);
              setEditError("");
            }
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Edit User
                  </h3>
                  <p className="text-xs text-zinc-500 font-mono">
                    @{editTarget.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isSavingEdit) {
                    setEditTarget(null);
                    setEditError("");
                  }
                }}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {isLoadingEditUser && (
                <div className="text-xs text-zinc-400 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading latest user details...</span>
                </div>
              )}

              {editError && (
                <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label htmlFor="edit-name" className={labelClass}>
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="edit-username" className={labelClass}>
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  id="edit-username"
                  type="text"
                  required
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="edit-email" className={labelClass}>
                  Email <span className="text-zinc-400 font-normal normal-case">(optional)</span>
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="Optional email address"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="edit-password" className={labelClass}>
                  Password <span className="text-zinc-400 font-normal normal-case">(optional)</span>
                </label>
                <div className="relative">
                  <input
                    id="edit-password"
                    type={showEditPassword ? "text" : "password"}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Leave blank to keep current password"
                    className={`${inputClass} pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 px-2.5 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    title={showEditPassword ? "Hide password" : "Show password"}
                  >
                    {showEditPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                  <input
                    type="checkbox"
                    checked={editIsAdmin}
                    onChange={(e) => setEditIsAdmin(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    Is Admin
                  </span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditTarget(null);
                    setEditError("");
                  }}
                  disabled={isSavingEdit}
                  className={secondaryBtn}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className={primaryBtn}
                >
                  {isSavingEdit ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => {
            if (!isDeleting) setDeleteTarget(null);
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Delete user
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Are you sure you want to delete{" "}
                  <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                    @{deleteTarget.username}
                  </span>
                  ?
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className={secondaryBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-xs disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete user</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
